/**
 * Switch Polling Service — Read-Only SNMP monitoring
 * Polls every 2 minutes, saves port status, fires alerts on changes
 * Sends Email + Telegram notifications based on settings
 */
const pool         = require('../config/database');
const { getSysInfo, getPorts, getMacTable } = require('../utils/snmpSwitchClient');
const logger       = require('../utils/logger');
const { sendSwitchAlertEmail, sendSwitchDailyReportEmail } = require('./emailService');
const { sendSwitchTelegramAlert, sendSwitchDailyTelegram } = require('../utils/telegramBot');

const POLL_INTERVAL_MS = 2 * 60 * 1000; // 2 دقائق
let   pollingTimer     = null;
let   dailyReportTimer = null;
let   notifySettings   = null;  // cached notification settings

// ─── In-memory cache: port → connected devices ──────────────────────────────
// Structure: portDeviceCache[switchId][ifIndex] = [{ mac, ip, hostname, assignedTo, department }]
const portDeviceCache  = {};
let   macCacheCycle    = 0;        // refresh MAC cache every 5th poll (~10 min)
const MAC_CACHE_EVERY  = 5;

/**
 * Refresh MAC-to-port cache for a switch — fetches MAC table via SNMP
 * and cross-references with network_ips for device identity.
 */
async function refreshPortDeviceCache(sw) {
  try {
    const macs = await getMacTable(sw.ip_address, sw.snmp_community, sw.snmp_port || 161);
    if (!macs || macs.length === 0) return;

    // Load network_ips in bulk
    const { rows: ipRows } = await pool.query(`
      SELECT n.mac_address, n.ip_address, n.hostname, n.assigned_to,
             d.name AS department, e.full_name AS employee_name
      FROM network_ips n
      LEFT JOIN departments d ON d.id = n.department_id
      LEFT JOIN employees e ON e.id = n.employee_id
      WHERE n.mac_address IS NOT NULL AND n.mac_address != ''
    `);
    const ipMap = {};
    for (const r of ipRows) {
      ipMap[r.mac_address.toLowerCase().replace(/-/g, ':')] = r;
    }

    // Build per-port device map
    const swCache = {};
    for (const m of macs) {
      if (!swCache[m.ifIndex]) swCache[m.ifIndex] = [];
      const info = ipMap[m.mac] || {};
      swCache[m.ifIndex].push({
        mac:        m.mac,
        vlan:       m.vlan,
        ip:         info.ip_address || null,
        hostname:   info.hostname || null,
        assignedTo: info.assigned_to || null,
        employee:   info.employee_name || null,
        department: info.department || null,
      });
    }
    portDeviceCache[sw.id] = swCache;
    logger.debug(`[SwitchPoll] MAC cache refreshed for ${sw.name}: ${macs.length} MACs`);
  } catch (err) {
    logger.debug(`[SwitchPoll] MAC cache refresh failed for ${sw.name}: ${err.message}`);
  }
}

/**
 * Look up cached devices for a port
 */
function getCachedDevices(switchId, ifIndex) {
  return (portDeviceCache[switchId] && portDeviceCache[switchId][ifIndex]) || [];
}

// Load notification settings from DB (refresh every poll cycle)
async function loadNotifySettings() {
  try {
    const { rows } = await pool.query('SELECT * FROM notification_preferences WHERE id = 1');
    notifySettings = rows[0] || {};
  } catch { notifySettings = {}; }
}

// Send notification (email + telegram) for a switch alert
async function notifyAlert(alertType, switchName, switchIp, portName, message, devices) {
  if (!notifySettings) await loadNotifySettings();
  const s = notifySettings;

  // Check per-type toggles
  const shouldSend = {
    switch_offline: s.switch_notify_offline,
    switch_online:  s.switch_notify_online,
    port_down:      s.switch_notify_port_down,
    port_up:        s.switch_notify_port_up,
  }[alertType];

  if (!shouldSend) return;

  const alert = { alertType, switchName, switchIp, portName, message, devices: devices || [] };

  // Email
  if (s.switch_alerts_email) {
    sendSwitchAlertEmail(alert).catch(e => logger.error('[SwitchNotify] email error:', e.message));
  }

  // Telegram
  if (s.switch_alerts_telegram && s.switch_telegram_bot_token && s.switch_telegram_chat_id) {
    sendSwitchTelegramAlert(s.switch_telegram_bot_token, s.switch_telegram_chat_id, alert)
      .catch(e => logger.error('[SwitchNotify] telegram error:', e.message));
  }
}

// ─── Poll one switch ─────────────────────────────────────────────────────────
async function pollSwitch(sw) {
  try {
    // 1. SysInfo
    const sysInfo = await getSysInfo(sw.ip_address, sw.snmp_community, sw.snmp_port);

    // 2. Ports
    const ports = await getPorts(sw.ip_address, sw.snmp_community, sw.snmp_port);

    const activePorts = ports.filter(p => p.if_oper_status === 'up').length;

    // 3. Update switches table
    await pool.query(`
      UPDATE switches SET
        status         = 'online',
        sys_name       = $1,
        sys_descr      = $2,
        uptime_seconds = $3,
        total_ports    = $4,
        active_ports   = $5,
        last_polled_at = NOW(),
        updated_at     = NOW()
      WHERE id = $6
    `, [sysInfo.sysName, sysInfo.sysDescr, sysInfo.uptimeSeconds,
        ports.length, activePorts, sw.id]);

    // 4. Get previous port statuses for alerting
    const prev = await pool.query(
      'SELECT if_index, if_oper_status, if_name FROM switch_ports WHERE switch_id = $1',
      [sw.id]
    );
    const prevMap = {};
    for (const row of prev.rows) prevMap[row.if_index] = row;

    // 5. Upsert ports + fire alerts
    for (const p of ports) {
      await pool.query(`
        INSERT INTO switch_ports
          (switch_id, if_index, if_name, if_alias, if_type, if_speed_mbps,
           if_admin_status, if_oper_status, in_octets, out_octets, in_errors, out_errors, last_updated_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())
        ON CONFLICT (switch_id, if_index) DO UPDATE SET
          if_name         = EXCLUDED.if_name,
          if_alias        = EXCLUDED.if_alias,
          if_speed_mbps   = EXCLUDED.if_speed_mbps,
          if_admin_status = EXCLUDED.if_admin_status,
          if_oper_status  = EXCLUDED.if_oper_status,
          in_octets       = EXCLUDED.in_octets,
          out_octets      = EXCLUDED.out_octets,
          in_errors       = EXCLUDED.in_errors,
          out_errors      = EXCLUDED.out_errors,
          last_updated_at = NOW()
      `, [sw.id, p.if_index, p.if_name, p.if_alias, p.if_type, p.if_speed_mbps,
          p.if_admin_status, p.if_oper_status, p.in_octets, p.out_octets,
          p.in_errors, p.out_errors]);

      // Alert: Port Down
      const old = prevMap[p.if_index];
      if (old && old.if_oper_status === 'up' && p.if_oper_status === 'down'
          && p.if_admin_status === 'up') {
        const devices = getCachedDevices(sw.id, p.if_index);
        await createAlert(sw.id, p.if_index, p.if_name, 'port_down',
          `البورت ${p.if_name} على ${sw.name} انقطع`, sw.name, sw.ip_address, devices);
      }
      // Alert: Port recovered
      if (old && old.if_oper_status === 'down' && p.if_oper_status === 'up') {
        await resolvePortAlerts(sw.id, p.if_index);
        await createAlert(sw.id, p.if_index, p.if_name, 'port_up',
          `البورت ${p.if_name} على ${sw.name} عاد للعمل`, sw.name, sw.ip_address);
      }
    }

    // 6. Append history for dashboard traffic charts
    if (ports.length > 0) {
      const vals = ports.map((p, i) => {
        const off = i * 6;
        return `($${off+1},$${off+2},$${off+3},$${off+4},$${off+5},$${off+6})`;
      }).join(',');
      const params = ports.flatMap(p => [sw.id, p.if_index, p.in_octets, p.out_octets, p.in_errors, p.out_errors]);
      await pool.query(
        `INSERT INTO switch_port_history (switch_id, if_index, in_octets, out_octets, in_errors, out_errors) VALUES ${vals}`,
        params
      );
    }

    // If switch was offline before → alert online
    if (sw.status === 'offline' || sw.status === 'unknown') {
      await createAlert(sw.id, null, null, 'switch_online',
        `السويتش ${sw.name} (${sw.ip_address}) عاد للاتصال`, sw.name, sw.ip_address);
    }

  } catch (err) {
    // Switch unreachable
    await pool.query(
      `UPDATE switches SET status = 'offline', last_polled_at = NOW() WHERE id = $1`,
      [sw.id]
    );
    if (sw.status !== 'offline') {
      await createAlert(sw.id, null, null, 'switch_offline',
        `السويتش ${sw.name} (${sw.ip_address}) غير متاح`, sw.name, sw.ip_address);
    }
    logger.warn(`[SwitchPoll] ${sw.name} unreachable: ${err.message}`);
  }
}

async function createAlert(switchId, ifIndex, ifName, alertType, message, switchName, switchIp, devices) {
  try {
    await pool.query(`
      INSERT INTO switch_alerts (switch_id, if_index, if_name, alert_type, message)
      VALUES ($1, $2, $3, $4, $5)
    `, [switchId, ifIndex, ifName, alertType, message]);
    // Fire notification
    notifyAlert(alertType, switchName || '', switchIp || '', ifName, message, devices);
  } catch (e) {
    logger.error('[SwitchPoll] createAlert error:', e.message);
  }
}

async function resolvePortAlerts(switchId, ifIndex) {
  await pool.query(`
    UPDATE switch_alerts SET is_resolved = true, resolved_at = NOW()
    WHERE switch_id = $1 AND if_index = $2 AND alert_type = 'port_down' AND is_resolved = false
  `, [switchId, ifIndex]);
}

// ─── Poll all enabled switches ────────────────────────────────────────────────
async function pollAll() {
  try {
    await loadNotifySettings(); // refresh settings each cycle
    const { rows } = await pool.query(
      `SELECT id, name, ip_address, snmp_community, snmp_port, status
       FROM switches WHERE polling_enabled = true`
    );
    if (rows.length === 0) return;

    // Refresh MAC cache every N cycles (~10 min) to know what's connected to each port
    macCacheCycle++;
    if (macCacheCycle >= MAC_CACHE_EVERY) {
      macCacheCycle = 0;
      const onlineSwitches = rows.filter(s => s.status === 'online');
      logger.debug(`[SwitchPoll] Refreshing MAC cache for ${onlineSwitches.length} switch(es)…`);
      await Promise.allSettled(onlineSwitches.map(refreshPortDeviceCache));
    }

    logger.debug(`[SwitchPoll] Polling ${rows.length} switch(es)…`);
    await Promise.allSettled(rows.map(pollSwitch));
    // Cleanup old history (keep 24h)
    await pool.query(`DELETE FROM switch_port_history WHERE polled_at < NOW() - INTERVAL '24 hours'`);
  } catch (err) {
    logger.error('[SwitchPoll] pollAll error:', err.message);
  }
}

// ─── Daily Report ─────────────────────────────────────────────────────────────
async function sendDailyReport() {
  try {
    await loadNotifySettings();
    const s = notifySettings;
    if (!s.switch_daily_report) return;

    const { rows } = await pool.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status='online')::int  AS online,
        COUNT(*) FILTER (WHERE status='offline')::int  AS offline,
        COUNT(*) FILTER (WHERE status='unknown')::int  AS unknown,
        COALESCE(SUM(total_ports),0)::int  AS total_ports,
        COALESCE(SUM(active_ports),0)::int AS active_ports
      FROM switches
    `);
    const alerts = await pool.query(
      `SELECT COUNT(*) FILTER (WHERE is_resolved=false)::int AS unresolved,
              COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE)::int AS today
       FROM switch_alerts`
    );

    const stats = {
      ...rows[0],
      unresolvedAlerts: alerts.rows[0].unresolved,
      alertsToday:      alerts.rows[0].today,
    };

    // Email
    if (s.switch_alerts_email) {
      sendSwitchDailyReportEmail(stats).catch(e => logger.error('[DailyReport] email:', e.message));
    }
    // Telegram
    if (s.switch_alerts_telegram && s.switch_telegram_bot_token && s.switch_telegram_chat_id) {
      sendSwitchDailyTelegram(s.switch_telegram_bot_token, s.switch_telegram_chat_id, stats)
        .catch(e => logger.error('[DailyReport] telegram:', e.message));
    }

    logger.info('[SwitchPoll] Daily report sent');
  } catch (err) {
    logger.error('[SwitchPoll] sendDailyReport error:', err.message);
  }
}

// Schedule daily report — checks every hour if it's time
function scheduleDailyReport() {
  let lastSentDate = null;
  dailyReportTimer = setInterval(async () => {
    await loadNotifySettings();
    if (!notifySettings?.switch_daily_report) return;
    const now = new Date();
    const hour = now.getHours();
    const today = now.toDateString();
    const targetHour = notifySettings.switch_daily_report_hour ?? 8;
    if (hour === targetHour && lastSentDate !== today) {
      lastSentDate = today;
      sendDailyReport();
    }
  }, 60 * 60 * 1000); // check every hour
}

// ─── Start / Stop ─────────────────────────────────────────────────────────────
function startSwitchPolling() {
  logger.info('[SwitchPoll] Starting switch polling service (interval: 2 min)');
  loadNotifySettings();
  pollAll();
  pollingTimer = setInterval(pollAll, POLL_INTERVAL_MS);
  scheduleDailyReport();
}

function stopSwitchPolling() {
  if (pollingTimer) { clearInterval(pollingTimer); pollingTimer = null; }
  if (dailyReportTimer) { clearInterval(dailyReportTimer); dailyReportTimer = null; }
}

module.exports = { startSwitchPolling, stopSwitchPolling, pollAll, pollSwitch };
