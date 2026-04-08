const pool                           = require('../config/database');
const { getSysInfo, getMacTable: snmpGetMacTable, getNeighbors: snmpGetNeighbors } = require('../utils/snmpSwitchClient');
const { pollAll, pollSwitch }        = require('../services/switchPollingService');
const { sendTelegramMessage }        = require('../utils/telegramBot');
const logger                         = require('../utils/logger');

// ─── GET /switches ────────────────────────────────────────────────────────────
const getAll = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, name, ip_address, location, group_name, model, os_version,
             snmp_community, snmp_port, status, uptime_seconds, sys_name, sys_descr,
             total_ports, active_ports, polling_enabled, last_polled_at, created_at
      FROM switches ORDER BY group_name, name
    `);
    res.json(rows);
  } catch (err) {
    logger.error('[Switches] getAll:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── GET /switches/stats ──────────────────────────────────────────────────────
const getStats = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        COUNT(*)                                         AS total,
        COUNT(*) FILTER (WHERE status = 'online')        AS online,
        COUNT(*) FILTER (WHERE status = 'offline')       AS offline,
        COUNT(*) FILTER (WHERE status = 'unknown')       AS unknown,
        COALESCE(SUM(total_ports),  0)                   AS total_ports,
        COALESCE(SUM(active_ports), 0)                   AS active_ports,
        COUNT(DISTINCT group_name)                       AS groups
      FROM switches
    `);
    const alerts = await pool.query(
      `SELECT COUNT(*) AS unresolved FROM switch_alerts WHERE is_resolved = false`
    );
    res.json({ ...rows[0], unresolved_alerts: Number(alerts.rows[0].unresolved) });
  } catch (err) {
    logger.error('[Switches] getStats:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── GET /switches/alerts ─────────────────────────────────────────────────────
const getAlerts = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT a.*, s.name AS switch_name, s.ip_address
      FROM switch_alerts a
      JOIN switches s ON s.id = a.switch_id
      WHERE a.is_resolved = false
      ORDER BY a.created_at DESC
      LIMIT 100
    `);
    res.json(rows);
  } catch (err) {
    logger.error('[Switches] getAlerts:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── PUT /switches/alerts/:id/resolve ────────────────────────────────────────
const resolveAlert = async (req, res) => {
  try {
    await pool.query(
      `UPDATE switch_alerts SET is_resolved = true, resolved_at = NOW()
       WHERE id = $1`,
      [req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    logger.error('[Switches] resolveAlert:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── PUT /switches/alerts/resolve-all ────────────────────────────────────────
const resolveAllAlerts = async (req, res) => {
  try {
    await pool.query(
      `UPDATE switch_alerts SET is_resolved = true, resolved_at = NOW()
       WHERE is_resolved = false`
    );
    res.json({ success: true });
  } catch (err) {
    logger.error('[Switches] resolveAllAlerts:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── GET /switches/:id/ports ──────────────────────────────────────────────────
const getSwitchPorts = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM switch_ports WHERE switch_id = $1 ORDER BY if_index`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    logger.error('[Switches] getPorts:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── POST /switches/:id/test ──────────────────────────────────────────────────
const testConnection = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ip_address, snmp_community, snmp_port FROM switches WHERE id = $1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Switch not found' });
    const sw = rows[0];
    const info = await getSysInfo(sw.ip_address, sw.snmp_community, sw.snmp_port || 161);
    res.json({ success: true, ...info });
  } catch (err) {
    res.status(200).json({ success: false, error: err.message });
  }
};

// ─── POST /switches/poll-now ──────────────────────────────────────────────────
const pollNow = async (req, res) => {
  try {
    pollAll();
    res.json({ success: true, message: 'Polling started' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── POST /switches ───────────────────────────────────────────────────────────
const createSwitch = async (req, res) => {
  const { name, ip_address, location, group_name, snmp_community, snmp_port } = req.body;
  try {
    const { rows } = await pool.query(`
      INSERT INTO switches (name, ip_address, location, group_name, snmp_community, snmp_port)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [name, ip_address, location, group_name,
        snmp_community || 'public', snmp_port || 161]);
    res.status(201).json(rows[0]);
    // Poll immediately so status shows online without waiting 2 min
    pollSwitch(rows[0]).catch(() => {});
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'IP already exists' });
    logger.error('[Switches] create:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── PUT /switches/:id ────────────────────────────────────────────────────────
const updateSwitch = async (req, res) => {
  const { name, ip_address, location, group_name, snmp_community, snmp_port, polling_enabled } = req.body;
  try {
    const { rows } = await pool.query(`
      UPDATE switches SET
        name             = COALESCE($1, name),
        ip_address       = COALESCE($2, ip_address),
        location         = COALESCE($3, location),
        group_name       = COALESCE($4, group_name),
        snmp_community   = COALESCE($5, snmp_community),
        snmp_port        = COALESCE($6, snmp_port),
        polling_enabled  = COALESCE($7, polling_enabled),
        updated_at       = NOW()
      WHERE id = $8 RETURNING *
    `, [name, ip_address, location, group_name, snmp_community,
        snmp_port, polling_enabled, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Switch not found' });
    res.json(rows[0]);
  } catch (err) {
    logger.error('[Switches] update:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── DELETE /switches/:id ────────────────────────────────────────────────────
const deleteSwitch = async (req, res) => {
  try {
    await pool.query('DELETE FROM switches WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    logger.error('[Switches] delete:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── GET /switches/dashboard ──────────────────────────────────────────────────
const getDashboard = async (req, res) => {
  try {
    const [statusDist, portDist, speedDist, trafficBySwitch, topErrors, errorsBySwitch, alertTypes, alertTimeline, groupStats, portUtilization, errorTrends] = await Promise.all([
      pool.query(`SELECT status, COUNT(*)::int AS count FROM switches GROUP BY status`),
      pool.query(`SELECT
        COUNT(*) FILTER (WHERE if_oper_status='up' AND if_admin_status='up')::int AS up,
        COUNT(*) FILTER (WHERE if_oper_status!='up' AND if_admin_status='up')::int AS down,
        COUNT(*) FILTER (WHERE if_admin_status='down')::int AS admin_down,
        COUNT(*) FILTER (WHERE if_type=161)::int AS lag
        FROM switch_ports`),
      pool.query(`SELECT
        CASE WHEN if_speed_mbps>=10000 THEN '10G' WHEN if_speed_mbps>=1000 THEN '1G' WHEN if_speed_mbps>=100 THEN '100M' ELSE 'Other' END AS speed,
        COUNT(*)::int AS count FROM switch_ports WHERE if_type=6 GROUP BY speed ORDER BY count DESC`),
      pool.query(`SELECT s.name,COALESCE(SUM(p.in_octets),0)::bigint AS in_octets,COALESCE(SUM(p.out_octets),0)::bigint AS out_octets
        FROM switches s LEFT JOIN switch_ports p ON p.switch_id=s.id GROUP BY s.id,s.name
        ORDER BY(COALESCE(SUM(p.in_octets),0)+COALESCE(SUM(p.out_octets),0))DESC LIMIT 10`),
      pool.query(`SELECT p.if_name,s.name AS switch_name,p.in_errors::bigint,p.out_errors::bigint,(p.in_errors+p.out_errors)::bigint AS total_errors
        FROM switch_ports p JOIN switches s ON s.id=p.switch_id WHERE(p.in_errors+p.out_errors)>0
        ORDER BY(p.in_errors+p.out_errors)DESC LIMIT 10`),
      pool.query(`SELECT s.name,COALESCE(SUM(p.in_errors+p.out_errors),0)::bigint AS total_errors
        FROM switches s LEFT JOIN switch_ports p ON p.switch_id=s.id GROUP BY s.id,s.name
        HAVING COALESCE(SUM(p.in_errors+p.out_errors),0)>0 ORDER BY total_errors DESC LIMIT 10`),
      pool.query(`SELECT alert_type,COUNT(*)::int AS count FROM switch_alerts GROUP BY alert_type`),
      pool.query(`SELECT date_trunc('hour',created_at) AS hour,COUNT(*)::int AS count
        FROM switch_alerts WHERE created_at>=NOW()-INTERVAL '24 hours' GROUP BY hour ORDER BY hour`),
      pool.query(`SELECT COALESCE(group_name,'Ungrouped') AS group_name,COUNT(*)::int AS total,
        COUNT(*) FILTER(WHERE status='online')::int AS online FROM switches GROUP BY group_name`),
      // Port bandwidth utilization (current snapshot)
      pool.query(`SELECT p.id, p.if_name, s.name AS switch_name, p.if_speed_mbps,
        p.in_octets::bigint, p.out_octets::bigint, p.if_oper_status, p.if_admin_status
        FROM switch_ports p JOIN switches s ON s.id=p.switch_id
        WHERE p.if_type=6 AND p.if_admin_status='up' AND p.if_speed_mbps>0
        ORDER BY (p.in_octets+p.out_octets) DESC LIMIT 50`),
      // Error trends per 30-min bucket (last 24h)
      pool.query(`SELECT date_trunc('hour', h.polled_at) +
        (EXTRACT(minute FROM h.polled_at)::int / 30) * INTERVAL '30 minutes' AS bucket,
        SUM(h.in_errors)::bigint AS in_errors, SUM(h.out_errors)::bigint AS out_errors
        FROM switch_port_history h WHERE h.polled_at >= NOW() - INTERVAL '24 hours'
        GROUP BY bucket ORDER BY bucket`),
    ]);
    res.json({
      switch_status:     statusDist.rows,
      port_status:       portDist.rows[0],
      port_speed:        speedDist.rows,
      traffic_by_switch: trafficBySwitch.rows,
      top_errors:        topErrors.rows,
      errors_by_switch:  errorsBySwitch.rows,
      alert_types:       alertTypes.rows,
      alert_timeline:    alertTimeline.rows,
      group_stats:       groupStats.rows,
      port_utilization:  portUtilization.rows,
      error_trends:      errorTrends.rows,
    });
  } catch (err) {
    logger.error('[Switches] getDashboard:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── GET /switches/traffic-history ────────────────────────────────────────────
const getTrafficHistory = async (req, res) => {
  try {
    const hours = Math.min(parseInt(req.query.hours) || 24, 72);
    const { rows } = await pool.query(`
      SELECT date_trunc('hour', polled_at) +
        (EXTRACT(minute FROM polled_at)::int / 30) * INTERVAL '30 minutes' AS bucket,
        SUM(in_octets)::bigint AS in_octets, SUM(out_octets)::bigint AS out_octets
      FROM switch_port_history WHERE polled_at >= NOW() - ($1 || ' hours')::INTERVAL
      GROUP BY bucket ORDER BY bucket
    `, [hours]);
    res.json(rows);
  } catch (err) {
    logger.error('[Switches] getTrafficHistory:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── GET /switches/:id/mac-table ─────────────────────────────────────────────
const getMacTableCtrl = async (req, res) => {
  try {
    const { rows: swRows } = await pool.query(
      `SELECT ip_address, snmp_community, snmp_port FROM switches WHERE id = $1`,
      [req.params.id]
    );
    if (!swRows.length) return res.status(404).json({ error: 'Switch not found' });
    const sw = swRows[0];

    // 1. Fetch MAC table via SNMP (live)
    const macEntries = await snmpGetMacTable(sw.ip_address, sw.snmp_community, sw.snmp_port || 161);

    // 2. ifIndex → ifName mapping from switch_ports
    const { rows: portRows } = await pool.query(
      `SELECT if_index, if_name FROM switch_ports WHERE switch_id = $1`,
      [req.params.id]
    );
    const ifMap = {};
    for (const p of portRows) ifMap[p.if_index] = p.if_name;

    // 3. Enrich with network_ips (mac → ip, hostname, assigned_to, department)
    const { rows: ipRows } = await pool.query(`
      SELECT n.mac_address, n.ip_address, n.hostname, n.assigned_to,
             d.name AS department
      FROM network_ips n
      LEFT JOIN departments d ON d.id = n.department_id
      WHERE n.mac_address IS NOT NULL AND n.mac_address != ''
    `);
    const ipMap = {};
    for (const r of ipRows) {
      const mac = r.mac_address.toLowerCase().replace(/-/g, ':');
      ipMap[mac] = { ip: r.ip_address, hostname: r.hostname, assignedTo: r.assigned_to, department: r.department };
    }

    // 4. Merge
    const result = macEntries.map(e => {
      const enriched = ipMap[e.mac] || {};
      return {
        mac:        e.mac,
        vlan:       e.vlan,
        ifIndex:    e.ifIndex,
        ifName:     ifMap[e.ifIndex] || `Port ${e.ifIndex}`,
        status:     e.status,
        ip:         enriched.ip || null,
        hostname:   enriched.hostname || null,
        assignedTo: enriched.assignedTo || null,
        department: enriched.department || null,
      };
    });

    res.json(result);
  } catch (err) {
    logger.error('[Switches] getMacTable:', err.message);
    res.status(500).json({ error: 'Failed to fetch MAC table' });
  }
};

// ─── GET /switches/:id/neighbors ─────────────────────────────────────────────
const getNeighborsCtrl = async (req, res) => {
  try {
    const { rows: swRows } = await pool.query(
      `SELECT ip_address, snmp_community, snmp_port FROM switches WHERE id = $1`,
      [req.params.id]
    );
    if (!swRows.length) return res.status(404).json({ error: 'Switch not found' });
    const sw = swRows[0];

    // 1. Fetch LLDP + CDP neighbors via SNMP
    const neighbors = await snmpGetNeighbors(sw.ip_address, sw.snmp_community, sw.snmp_port || 161);

    // 2. Resolve localIfIndex → ifName from switch_ports
    const { rows: portRows } = await pool.query(
      `SELECT if_index, if_name FROM switch_ports WHERE switch_id = $1`,
      [req.params.id]
    );
    const ifMap = {};
    for (const p of portRows) ifMap[p.if_index] = p.if_name;

    // 3. Try to match remote device to a known switch
    const { rows: allSwitches } = await pool.query(
      `SELECT id, name, ip_address, sys_name FROM switches`
    );
    const swByName = {};
    const swByIp   = {};
    for (const s of allSwitches) {
      if (s.sys_name) swByName[s.sys_name.toLowerCase()] = s;
      if (s.ip_address) swByIp[s.ip_address] = s;
    }

    const result = neighbors.map(n => {
      const localPortName = ifMap[n.localIfIndex] || `Port ${n.localIfIndex}`;
      // Try to find the remote switch in our inventory
      const rDev = n.remoteDevice.toLowerCase().split('.')[0]; // strip domain
      const matched = swByName[rDev] || swByIp[n.remoteIp] || null;
      return {
        ...n,
        localPort: localPortName,
        remoteSwitchId: matched?.id || null,
        remoteSwitchName: matched?.name || null,
      };
    });

    res.json(result);
  } catch (err) {
    logger.error('[Switches] getNeighbors:', err.message);
    res.status(500).json({ error: 'Failed to fetch neighbors' });
  }
};

// ─── GET /switches/topology ──────────────────────────────────────────────────
const getTopology = async (req, res) => {
  try {
    // Get all online switches
    const { rows: allSwitches } = await pool.query(
      `SELECT id, name, ip_address, location, group_name, status, sys_name,
              total_ports, active_ports, uptime_seconds, snmp_community, snmp_port
       FROM switches ORDER BY group_name, name`
    );
    // Get port ifIndex→ifName for all switches
    const { rows: allPorts } = await pool.query(
      `SELECT switch_id, if_index, if_name FROM switch_ports`
    );
    const ifMapBySw = {};
    for (const p of allPorts) {
      if (!ifMapBySw[p.switch_id]) ifMapBySw[p.switch_id] = {};
      ifMapBySw[p.switch_id][p.if_index] = p.if_name;
    }

    // Build lookup maps
    const swByName = {};
    const swByIp   = {};
    for (const s of allSwitches) {
      if (s.sys_name) swByName[s.sys_name.toLowerCase()] = s;
      if (s.ip_address) swByIp[s.ip_address] = s;
    }

    // Fetch neighbors from all online switches in parallel
    const onlineSwitches = allSwitches.filter(s => s.status === 'online');
    const neighborResults = await Promise.allSettled(
      onlineSwitches.map(async sw => {
        const neighbors = await snmpGetNeighbors(sw.ip_address, sw.snmp_community || 'public', sw.snmp_port || 161);
        return { switchId: sw.id, neighbors };
      })
    );

    // Build links (deduplicated)
    const links = [];
    const linkSet = new Set();

    for (const r of neighborResults) {
      if (r.status !== 'fulfilled') continue;
      const { switchId, neighbors: neighs } = r.value;
      const ifMap = ifMapBySw[switchId] || {};

      for (const n of neighs) {
        const rDev = n.remoteDevice.toLowerCase().split('.')[0];
        const matched = swByName[rDev] || swByIp[n.remoteIp] || null;
        if (!matched) continue; // only show links between known switches

        // Deduplicate: A→B and B→A are the same link
        const pair = [switchId, matched.id].sort().join('-');
        if (linkSet.has(pair)) continue;
        linkSet.add(pair);

        links.push({
          source:     switchId,
          target:     matched.id,
          sourcePort: ifMap[n.localIfIndex] || `Port ${n.localIfIndex}`,
          targetPort: n.remotePort || '',
          protocol:   n.protocol,
        });
      }
    }

    // Build nodes
    const nodes = allSwitches.map(s => ({
      id:          s.id,
      name:        s.name,
      ip:          s.ip_address,
      location:    s.location,
      group:       s.group_name,
      status:      s.status,
      totalPorts:  s.total_ports,
      activePorts: s.active_ports,
      uptime:      s.uptime_seconds,
    }));

    res.json({ nodes, links });
  } catch (err) {
    logger.error('[Switches] getTopology:', err.message);
    res.status(500).json({ error: 'Failed to build topology' });
  }
};

// ─── GET /switches/notify-settings ────────────────────────────────────────────
const getNotifySettings = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT switch_alerts_email, switch_alerts_telegram,
             switch_telegram_bot_token, switch_telegram_chat_id,
             switch_daily_report, switch_daily_report_hour,
             switch_notify_offline, switch_notify_online,
             switch_notify_port_down, switch_notify_port_up
      FROM notification_preferences WHERE id = 1
    `);
    res.json(rows[0] || {});
  } catch (err) {
    logger.error('[Switches] getNotifySettings:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── PUT /switches/notify-settings ───────────────────────────────────────────
const updateNotifySettings = async (req, res) => {
  const {
    switch_alerts_email, switch_alerts_telegram,
    switch_telegram_bot_token, switch_telegram_chat_id,
    switch_daily_report, switch_daily_report_hour,
    switch_notify_offline, switch_notify_online,
    switch_notify_port_down, switch_notify_port_up,
  } = req.body;
  try {
    const { rows } = await pool.query(`
      UPDATE notification_preferences SET
        switch_alerts_email       = COALESCE($1, switch_alerts_email),
        switch_alerts_telegram    = COALESCE($2, switch_alerts_telegram),
        switch_telegram_bot_token = COALESCE($3, switch_telegram_bot_token),
        switch_telegram_chat_id   = COALESCE($4, switch_telegram_chat_id),
        switch_daily_report       = COALESCE($5, switch_daily_report),
        switch_daily_report_hour  = COALESCE($6, switch_daily_report_hour),
        switch_notify_offline     = COALESCE($7, switch_notify_offline),
        switch_notify_online      = COALESCE($8, switch_notify_online),
        switch_notify_port_down   = COALESCE($9, switch_notify_port_down),
        switch_notify_port_up     = COALESCE($10, switch_notify_port_up),
        updated_at = NOW()
      WHERE id = 1 RETURNING
        switch_alerts_email, switch_alerts_telegram,
        switch_telegram_bot_token, switch_telegram_chat_id,
        switch_daily_report, switch_daily_report_hour,
        switch_notify_offline, switch_notify_online,
        switch_notify_port_down, switch_notify_port_up
    `, [
      switch_alerts_email ?? null, switch_alerts_telegram ?? null,
      switch_telegram_bot_token ?? null, switch_telegram_chat_id ?? null,
      switch_daily_report ?? null, switch_daily_report_hour ?? null,
      switch_notify_offline ?? null, switch_notify_online ?? null,
      switch_notify_port_down ?? null, switch_notify_port_up ?? null,
    ]);
    res.json(rows[0]);
  } catch (err) {
    logger.error('[Switches] updateNotifySettings:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── POST /switches/test-telegram ────────────────────────────────────────────
const testTelegram = async (req, res) => {
  const { bot_token, chat_id } = req.body;
  try {
    await sendTelegramMessage(bot_token, chat_id, '✅ *تجربة ناجحة!*\nاتصال Telegram يعمل بنجاح مع نظام إدارة السويتشات.');
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
};

module.exports = {
  getAll, getStats, getAlerts, resolveAlert, resolveAllAlerts,
  getSwitchPorts, testConnection, pollNow, createSwitch, updateSwitch, deleteSwitch,
  getDashboard, getTrafficHistory, getMacTableCtrl, getNeighborsCtrl, getTopology,
  getNotifySettings, updateNotifySettings, testTelegram,
};
