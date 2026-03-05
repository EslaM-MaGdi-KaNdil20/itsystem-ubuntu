/**
 * Server Hardware Health Monitor — runs every 15 minutes
 * Checks CPU / RAM / Disk for all Proxmox-linked servers
 * + SMART status for physical disks on the node
 * Fires notifications (+ email for critical) when thresholds are crossed
 */

const pool = require('../config/database');
const ProxmoxService = require('../services/proxmoxService');

// ── Thresholds ─────────────────────────────────────────
const THRESHOLDS = {
  disk:  { warning: 80, critical: 90 },
  ram:   { warning: 85, critical: 95 },
  cpu:   { warning: 80, critical: 95 },
};

// De-dup window: don't re-alert same server+type within this many hours
const DEDUP_HOURS = 2;

// ── Helper: fire notification into the notifications table ──
async function createNotification(type, title, msg, link, refId) {
  try {
    await pool.query(
      `INSERT INTO notifications (type, title, message, link, ref_id) VALUES ($1,$2,$3,$4,$5)`,
      [type, title, msg, link, refId]
    );
  } catch (e) {
    console.error('[HealthMonitor] notification insert error:', e.message);
  }
}

// ── Helper: check de-dup ──
async function isDuplicate(serverId, alertType) {
  const r = await pool.query(
    `SELECT 1 FROM server_health_alerts
     WHERE server_id=$1 AND alert_type=$2 AND is_resolved=false
     AND created_at > NOW() - INTERVAL '${DEDUP_HOURS} hours'
     LIMIT 1`,
    [serverId, alertType]
  );
  return r.rows.length > 0;
}

// ── Helper: fire alert ──
async function fireAlert(server, alertType, severity, metricValue, threshold, message, details) {
  const dup = await isDuplicate(server.id, alertType);
  if (dup) return;

  // Insert alert row
  const ins = await pool.query(
    `INSERT INTO server_health_alerts
       (server_id, alert_type, severity, metric_value, threshold, message, details)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [server.id, alertType, severity, metricValue, threshold, message, JSON.stringify(details || {})]
  );
  const alertRow = ins.rows[0];

  // System notification
  const icon = severity === 'critical' ? '🔴' : '🟠';
  const notifTitle = `${icon} ${message}`;
  const notifMsg   = `السيرفر: ${server.name} | ${alertType} = ${metricValue}%`;
  await createNotification('server_health_alert', notifTitle, notifMsg, '/it/servers', alertRow.id);
  await pool.query(`UPDATE server_health_alerts SET notification_sent=true WHERE id=$1`, [alertRow.id]);

  // Email only for critical
  if (severity === 'critical') {
    try {
      const { sendServerHealthAlert } = require('../services/emailService');
      await sendServerHealthAlert(alertRow, server.name, null);
      await pool.query(`UPDATE server_health_alerts SET email_sent=true WHERE id=$1`, [alertRow.id]);
    } catch (e) {
      console.error('[HealthMonitor] email error:', e.message);
    }
  }

  console.log(`[HealthMonitor] ${severity.toUpperCase()} alert — ${server.name} — ${alertType} = ${metricValue}`);
}

// ── Helper: auto-resolve old alerts when metric drops back below warning ──
async function autoResolve(serverId, alertType) {
  await pool.query(
    `UPDATE server_health_alerts
     SET is_resolved=true, resolved_at=NOW()
     WHERE server_id=$1 AND alert_type=$2 AND is_resolved=false`,
    [serverId, alertType]
  );
}

// ── Check one metric ──
async function checkMetric(server, metricType, value) {
  if (value == null || isNaN(value)) return;
  const thres = THRESHOLDS[metricType];
  const metricLabels = { disk: 'مساحة الديسك', ram: 'استخدام الذاكرة', cpu: 'استخدام المعالج' };
  const label = metricLabels[metricType] || metricType;

  if (value >= thres.critical) {
    await fireAlert(server, `${metricType}_high`, 'critical', value, thres.critical,
      `${label} وصل للحد الحرج: ${value}%`,
      { metric: metricType, value, threshold: thres.critical }
    );
  } else if (value >= thres.warning) {
    await fireAlert(server, `${metricType}_high`, 'warning', value, thres.warning,
      `${label} مرتفع: ${value}%`,
      { metric: metricType, value, threshold: thres.warning }
    );
  } else {
    // Metric back to normal — resolve any open alert
    await autoResolve(server.id, `${metricType}_high`);
  }
}

// ── Check SMART status for node disks ──
async function checkNodeDisks(svc, node, server) {
  try {
    const disks = await svc.getNodeDisks(node);
    if (!Array.isArray(disks)) return;
    for (const disk of disks) {
      const health = (disk.health || '').toUpperCase();
      const diskName = disk.devpath || disk.name || 'unknown';
      if (health === 'FAILED') {
        await fireAlert(server, 'smart_failed', 'critical', null, null,
          `فشل فحص SMART للقرص ${diskName} على السيرفر ${server.name}`,
          { disk: diskName, health, node }
        );
      } else if (health === 'UNKNOWN' || health === 'WEAROUT') {
        await fireAlert(server, 'disk_smart_warning', 'warning', null, null,
          `تحذير SMART للقرص ${diskName}: ${health}`,
          { disk: diskName, health, node }
        );
      } else {
        // Healthy — resolve SMART alerts for this server if any
        await pool.query(
          `UPDATE server_health_alerts SET is_resolved=true, resolved_at=NOW()
           WHERE server_id=$1 AND alert_type='smart_failed' AND is_resolved=false`,
          [server.id]
        );
      }
    }
  } catch (e) {
    console.error(`[HealthMonitor] SMART check error (${server.name}):`, e.message);
  }
}

// ── Main check function ──
async function runHealthCheck() {
  console.log('[HealthMonitor] Running health check at', new Date().toLocaleTimeString());
  try {
    // Get active Proxmox config
    const cfgRes = await pool.query('SELECT * FROM proxmox_config WHERE is_active=true LIMIT 1');
    if (!cfgRes.rows.length) {
      console.log('[HealthMonitor] No active Proxmox config — skipping');
      return;
    }
    const svc = new ProxmoxService(cfgRes.rows[0]);

    // Get all servers with Proxmox VMID
    const serversRes = await pool.query(
      `SELECT id, name, proxmox_vmid, proxmox_node FROM servers WHERE proxmox_vmid IS NOT NULL AND proxmox_node IS NOT NULL`
    );
    if (!serversRes.rows.length) {
      console.log('[HealthMonitor] No Proxmox-linked servers found');
      return;
    }

    const nodesCheckedForSmart = new Set();

    for (const server of serversRes.rows) {
      try {
        const node = server.proxmox_node;

        // Fetch live stats (try qemu first, then lxc)
        let stats = await svc.getGuestHealthStats(node, server.proxmox_vmid, 'qemu');
        if (!stats || stats.vmstatus === 'stopped') {
          stats = await svc.getGuestHealthStats(node, server.proxmox_vmid, 'lxc');
        }

        if (!stats) {
          console.log(`[HealthMonitor] No stats for ${server.name} (VMID ${server.proxmox_vmid})`);
          continue;
        }

        // Only check running VMs
        if (stats.vmstatus && stats.vmstatus !== 'running') {
          console.log(`[HealthMonitor] Skipping ${server.name} — status: ${stats.vmstatus}`);
          continue;
        }

        // Check CPU / RAM / Disk
        await checkMetric(server, 'cpu',  stats.cpu_percent);
        await checkMetric(server, 'ram',  stats.ram_percent);
        await checkMetric(server, 'disk', stats.disk_percent);

        // Save snapshot
        await pool.query(
          `INSERT INTO server_health_snapshots
             (server_id, cpu_percent, ram_total_gb, ram_used_gb, ram_percent,
              disk_total_gb, disk_used_gb, disk_percent, uptime_seconds, source)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'proxmox')`,
          [server.id, stats.cpu_percent, stats.ram_total_gb, stats.ram_used_gb, stats.ram_percent,
           stats.disk_total_gb, stats.disk_used_gb, stats.disk_percent, stats.uptime_seconds]
        );

        // SMART check (once per node per run)
        if (!nodesCheckedForSmart.has(node)) {
          nodesCheckedForSmart.add(node);
          await checkNodeDisks(svc, node, server);
        }

      } catch (serverErr) {
        console.error(`[HealthMonitor] Error checking ${server.name}:`, serverErr.message);
      }
    }

    // Prune old snapshots (keep last 1000 per server)
    await pool.query(`
      DELETE FROM server_health_snapshots
      WHERE id NOT IN (
        SELECT id FROM (
          SELECT id, ROW_NUMBER() OVER (PARTITION BY server_id ORDER BY recorded_at DESC) rn
          FROM server_health_snapshots
        ) ranked WHERE rn <= 1000
      )
    `);

    console.log('[HealthMonitor] ✅ Check complete');
  } catch (err) {
    console.error('[HealthMonitor] Fatal error:', err.message);
  }
}

// ── Start the cron job ──
function startHealthMonitor() {
  const INTERVAL_MS = 15 * 60 * 1000; // 15 minutes
  console.log('[HealthMonitor] Started — checking every 15 minutes');
  // Run immediately on startup (after 30s delay to let server settle)
  setTimeout(() => {
    runHealthCheck();
    setInterval(runHealthCheck, INTERVAL_MS);
  }, 30 * 1000);
}

module.exports = { startHealthMonitor, runHealthCheck };
