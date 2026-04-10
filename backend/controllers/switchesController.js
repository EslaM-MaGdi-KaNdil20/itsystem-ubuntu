const pool                           = require('../config/database');
const { getSysInfo, getMacTable: snmpGetMacTable, getNeighbors: snmpGetNeighbors, getVlans: snmpGetVlans, getPoeStatus: snmpGetPoe, getHealth: snmpGetHealth, getStpStatus: snmpGetStp, getPortSecurity: snmpGetPortSec } = require('../utils/snmpSwitchClient');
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

// ─── GET /switches/:id/vlans ─────────────────────────────────────────────────
const getVlansCtrl = async (req, res) => {
  const { id } = req.params;
  try {
    const sw = await pool.query('SELECT ip_address, snmp_community, snmp_port, name FROM switches WHERE id=$1', [id]);
    if (!sw.rows.length) return res.status(404).json({ error: 'Switch not found' });
    const { ip_address, snmp_community, snmp_port, name } = sw.rows[0];

    const { vlans, portVlanMap } = await snmpGetVlans(ip_address, snmp_community, snmp_port);

    // Enrich with port names from switch_ports
    const portsRes = await pool.query('SELECT if_index, if_name, if_oper_status, if_speed_mbps FROM switch_ports WHERE switch_id=$1', [id]);
    const portMap = {};
    for (const p of portsRes.rows) portMap[p.if_index] = p;

    // Build enriched portVlanMap
    const enrichedPorts = {};
    for (const [ifIdx, info] of Object.entries(portVlanMap)) {
      const p = portMap[ifIdx];
      enrichedPorts[ifIdx] = {
        ...info,
        ifName:    p?.if_name || `if${ifIdx}`,
        status:    p?.if_oper_status || 'unknown',
        speedMbps: p?.if_speed_mbps || 0,
      };
    }

    res.json({ switchName: name, vlans, portVlanMap: enrichedPorts });
  } catch (err) {
    logger.error('[Switches] getVlans error:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// ─── GET /switches/vlans/overview — all switches VLAN summary ────────────────
const getVlanOverview = async (req, res) => {
  try {
    const { rows: allSw } = await pool.query(
      `SELECT id, name, ip_address, snmp_community, snmp_port FROM switches WHERE status='online' AND polling_enabled=true`
    );

    const results = await Promise.allSettled(
      allSw.map(async (sw) => {
        const { vlans } = await snmpGetVlans(sw.ip_address, sw.snmp_community, sw.snmp_port);
        return { switchId: sw.id, switchName: sw.name, ip: sw.ip_address, vlans };
      })
    );

    const overview = results
      .filter(r => r.status === 'fulfilled')
      .map(r => r.value);

    // Build global VLAN summary
    const vlanMap = {};
    for (const sw of overview) {
      for (const v of sw.vlans) {
        if (!vlanMap[v.id]) vlanMap[v.id] = { id: v.id, name: v.name, switches: [] };
        vlanMap[v.id].switches.push({ switchId: sw.switchId, switchName: sw.switchName, portCount: v.portCount });
      }
    }

    res.json({ perSwitch: overview, globalVlans: Object.values(vlanMap).sort((a, b) => a.id - b.id) });
  } catch (err) {
    logger.error('[Switches] getVlanOverview error:', err.message);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getAll, getStats, getAlerts, resolveAlert, resolveAllAlerts,
  getSwitchPorts, testConnection, pollNow, createSwitch, updateSwitch, deleteSwitch,
  getDashboard, getTrafficHistory, getMacTableCtrl, getNeighborsCtrl, getTopology,
  getNotifySettings, updateNotifySettings, testTelegram,
  getVlansCtrl, getVlanOverview,
};

// ─── GET /switches/:id/poe ───────────────────────────────────────────────────
const getPoeCtrl = async (req, res) => {
  const { id } = req.params;
  try {
    const sw = await pool.query('SELECT ip_address, snmp_community, snmp_port, name FROM switches WHERE id=$1', [id]);
    if (!sw.rows.length) return res.status(404).json({ error: 'Switch not found' });
    const { ip_address, snmp_community, snmp_port, name } = sw.rows[0];

    const poe = await snmpGetPoe(ip_address, snmp_community, snmp_port);

    // Enrich ports with ifName
    if (poe.supported) {
      const portsRes = await pool.query('SELECT if_index, if_name FROM switch_ports WHERE switch_id=$1', [id]);
      const portMap = {};
      for (const p of portsRes.rows) portMap[p.if_index] = p.if_name;
      for (const p of poe.ports) {
        p.ifName = portMap[p.ifIndex] || `if${p.ifIndex}`;
      }
    }

    res.json({ switchName: name, ...poe });
  } catch (err) {
    logger.error('[Switches] getPoe error:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// ─── GET /switches/:id/health ────────────────────────────────────────────────
const getHealthCtrl = async (req, res) => {
  const { id } = req.params;
  try {
    const sw = await pool.query('SELECT ip_address, snmp_community, snmp_port, name FROM switches WHERE id=$1', [id]);
    if (!sw.rows.length) return res.status(404).json({ error: 'Switch not found' });
    const { ip_address, snmp_community, snmp_port, name } = sw.rows[0];

    const health = await snmpGetHealth(ip_address, snmp_community, snmp_port);
    res.json({ switchName: name, ...health });
  } catch (err) {
    logger.error('[Switches] getHealth error:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// ─── GET /switches/health/overview — all switches health ─────────────────────
const getHealthOverview = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, ip_address, snmp_community, snmp_port FROM switches WHERE status='online' AND polling_enabled=true`
    );
    const results = await Promise.allSettled(
      rows.map(async (sw) => {
        const health = await snmpGetHealth(sw.ip_address, sw.snmp_community, sw.snmp_port);
        return { switchId: sw.id, switchName: sw.name, ip: sw.ip_address, ...health };
      })
    );
    res.json(results.filter(r => r.status === 'fulfilled').map(r => r.value));
  } catch (err) {
    logger.error('[Switches] getHealthOverview error:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// ─── GET /switches/availability ──────────────────────────────────────────────
const getAvailability = async (req, res) => {
  const days = Math.min(parseInt(req.query.days) || 30, 90);
  try {
    const since = new Date(Date.now() - days * 86400000).toISOString();

    // Get all switches
    const { rows: allSw } = await pool.query('SELECT id, name, ip_address, group_name, status, uptime_seconds, last_polled_at FROM switches ORDER BY group_name, name');

    // Get online/offline alerts within timeframe
    const { rows: alertRows } = await pool.query(`
      SELECT switch_id, alert_type, created_at, resolved_at
      FROM switch_alerts
      WHERE alert_type IN ('switch_offline', 'switch_online')
        AND created_at >= $1
      ORDER BY switch_id, created_at
    `, [since]);

    // Group alerts by switch
    const alertMap = {};
    for (const a of alertRows) {
      if (!alertMap[a.switch_id]) alertMap[a.switch_id] = [];
      alertMap[a.switch_id].push(a);
    }

    const periodMs = days * 86400000;
    const results = allSw.map(sw => {
      const events = alertMap[sw.id] || [];
      let downtimeMs = 0;
      let outageCount = 0;
      let lastOffline = null;
      let downtimes = []; // for MTTR calc

      for (const ev of events) {
        if (ev.alert_type === 'switch_offline') {
          lastOffline = new Date(ev.created_at).getTime();
          outageCount++;
        } else if (ev.alert_type === 'switch_online' && lastOffline) {
          const dur = new Date(ev.created_at).getTime() - lastOffline;
          downtimeMs += dur;
          downtimes.push(dur);
          lastOffline = null;
        }
      }
      // If still offline (no matching online event)
      if (lastOffline && sw.status === 'offline') {
        const dur = Date.now() - lastOffline;
        downtimeMs += dur;
        downtimes.push(dur);
      }

      const uptimePct = periodMs > 0 ? Math.max(0, Math.min(100, ((periodMs - downtimeMs) / periodMs) * 100)) : 100;
      const mttrMs = downtimes.length > 0 ? downtimes.reduce((a, b) => a + b, 0) / downtimes.length : 0;

      return {
        switchId: sw.id,
        switchName: sw.name,
        ip: sw.ip_address,
        group: sw.group_name,
        status: sw.status,
        uptimeSeconds: sw.uptime_seconds,
        uptimePct: Math.round(uptimePct * 100) / 100,
        downtimeMinutes: Math.round(downtimeMs / 60000),
        outageCount,
        mttrMinutes: Math.round(mttrMs / 60000),
      };
    });

    // Timeline data (hourly buckets of offline events)
    const { rows: timeline } = await pool.query(`
      SELECT date_trunc('hour', created_at) AS hour,
             COUNT(*) FILTER (WHERE alert_type = 'switch_offline')::int AS offline_events,
             COUNT(*) FILTER (WHERE alert_type = 'switch_online')::int AS online_events
      FROM switch_alerts
      WHERE alert_type IN ('switch_offline', 'switch_online')
        AND created_at >= $1
      GROUP BY hour ORDER BY hour
    `, [since]);

    // Global summary
    const totalSwitches = allSw.length;
    const avgUptime = results.length > 0 ? Math.round(results.reduce((s, r) => s + r.uptimePct, 0) / results.length * 100) / 100 : 100;
    const totalOutages = results.reduce((s, r) => s + r.outageCount, 0);

    res.json({
      days,
      summary: { totalSwitches, avgUptime, totalOutages },
      perSwitch: results,
      timeline,
    });
  } catch (err) {
    logger.error('[Switches] getAvailability:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── GET /switches/port-utilization ──────────────────────────────────────────
const getPortUtilization = async (req, res) => {
  try {
    // All ports with switch info
    const { rows: ports } = await pool.query(`
      SELECT p.id, p.switch_id, p.if_index, p.if_name, p.if_alias, p.if_type,
             p.if_speed_mbps, p.if_admin_status, p.if_oper_status,
             p.in_octets::bigint AS in_octets, p.out_octets::bigint AS out_octets,
             p.in_errors::bigint AS in_errors, p.out_errors::bigint AS out_errors,
             s.name AS switch_name, s.ip_address, s.group_name, s.status AS switch_status
      FROM switch_ports p
      JOIN switches s ON s.id = p.switch_id
      WHERE p.if_type = 6
      ORDER BY s.group_name, s.name, p.if_index
    `);

    // Per-switch summary
    const switchMap = {};
    for (const p of ports) {
      if (!switchMap[p.switch_id]) {
        switchMap[p.switch_id] = { switchId: p.switch_id, switchName: p.switch_name, ip: p.ip_address, group: p.group_name, total: 0, up: 0, down: 0, adminDown: 0, unused: 0, highTraffic: 0, withErrors: 0 };
      }
      const sm = switchMap[p.switch_id];
      sm.total++;
      if (p.if_admin_status === 'down') sm.adminDown++;
      else if (p.if_oper_status === 'up') sm.up++;
      else { sm.down++; sm.unused++; }
      const totalOctets = Number(p.in_octets) + Number(p.out_octets);
      if (totalOctets > 1e9) sm.highTraffic++; // > 1GB traffic
      if (Number(p.in_errors) + Number(p.out_errors) > 0) sm.withErrors++;
    }

    // Top traffic ports
    const topTraffic = ports
      .filter(p => p.if_oper_status === 'up')
      .map(p => ({ ...p, totalOctets: Number(p.in_octets) + Number(p.out_octets) }))
      .sort((a, b) => b.totalOctets - a.totalOctets)
      .slice(0, 20);

    // Unused ports (admin up but oper down, zero traffic)
    const unused = ports
      .filter(p => p.if_admin_status === 'up' && p.if_oper_status !== 'up' && Number(p.in_octets) + Number(p.out_octets) === 0)
      .slice(0, 50);

    // Error ports
    const errorPorts = ports
      .filter(p => Number(p.in_errors) + Number(p.out_errors) > 0)
      .map(p => ({ ...p, totalErrors: Number(p.in_errors) + Number(p.out_errors) }))
      .sort((a, b) => b.totalErrors - a.totalErrors)
      .slice(0, 20);

    // Global summary
    const total = ports.length;
    const up = ports.filter(p => p.if_oper_status === 'up' && p.if_admin_status === 'up').length;
    const adminDown = ports.filter(p => p.if_admin_status === 'down').length;
    const utilPct = total > 0 ? Math.round((up / total) * 100) : 0;

    res.json({
      summary: { total, up, down: total - up - adminDown, adminDown, utilPct },
      perSwitch: Object.values(switchMap),
      topTraffic,
      unused,
      errorPorts,
    });
  } catch (err) {
    logger.error('[Switches] getPortUtilization:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ─── GET /switches/:id/stp ──────────────────────────────────────────────────
const getStpCtrl = async (req, res) => {
  const { id } = req.params;
  try {
    const sw = await pool.query('SELECT ip_address, snmp_community, snmp_port, name FROM switches WHERE id=$1', [id]);
    if (!sw.rows.length) return res.status(404).json({ error: 'Switch not found' });
    const { ip_address, snmp_community, snmp_port, name } = sw.rows[0];

    const stp = await snmpGetStp(ip_address, snmp_community, snmp_port);

    // Enrich ports with ifName
    if (stp.ports.length > 0) {
      const portsRes = await pool.query('SELECT if_index, if_name, if_oper_status FROM switch_ports WHERE switch_id=$1', [id]);
      const portMap = {};
      for (const p of portsRes.rows) portMap[p.if_index] = p;
      for (const p of stp.ports) {
        const sp = portMap[p.ifIndex];
        p.ifName = sp?.if_name || `if${p.ifIndex}`;
        p.operStatus = sp?.if_oper_status || 'unknown';
      }
    }

    // Try to identify root bridge switch name
    let rootSwitchName = null;
    if (stp.designatedRoot) {
      const { rows: allSw } = await pool.query('SELECT name, sys_descr FROM switches');
      // Can't easily match MAC to switch, but if isRoot, it's this switch
      if (stp.isRoot) rootSwitchName = name;
    }

    res.json({ switchName: name, rootSwitchName, ...stp });
  } catch (err) {
    logger.error('[Switches] getStp error:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// ─── GET /switches/:id/port-security ────────────────────────────────────────
const getPortSecurityCtrl = async (req, res) => {
  const { id } = req.params;
  try {
    const sw = await pool.query('SELECT ip_address, snmp_community, snmp_port, name FROM switches WHERE id=$1', [id]);
    if (!sw.rows.length) return res.status(404).json({ error: 'Switch not found' });
    const { ip_address, snmp_community, snmp_port, name } = sw.rows[0];

    const sec = await snmpGetPortSec(ip_address, snmp_community, snmp_port);

    // Enrich with ifName
    if (sec.supported && sec.ports.length > 0) {
      const portsRes = await pool.query('SELECT if_index, if_name, if_oper_status FROM switch_ports WHERE switch_id=$1', [id]);
      const portMap = {};
      for (const p of portsRes.rows) portMap[p.if_index] = p;
      for (const p of sec.ports) {
        const sp = portMap[p.ifIndex];
        p.ifName = sp?.if_name || `if${p.ifIndex}`;
        p.operStatus = sp?.if_oper_status || 'unknown';
      }
    }

    // Enrich lastViolationMac with network_ips data
    if (sec.supported) {
      const { rows: ipRows } = await pool.query(`
        SELECT n.mac_address, n.ip_address, n.hostname, n.assigned_to
        FROM network_ips n WHERE n.mac_address IS NOT NULL AND n.mac_address != ''
      `);
      const macMap = {};
      for (const r of ipRows) {
        macMap[r.mac_address.toLowerCase().replace(/-/g, ':')] = r;
      }
      for (const p of sec.ports) {
        if (p.lastViolationMac) {
          const info = macMap[p.lastViolationMac.toLowerCase()];
          p.lastViolationInfo = info ? { ip: info.ip_address, hostname: info.hostname, assignedTo: info.assigned_to } : null;
        }
      }
    }

    res.json({ switchName: name, ...sec });
  } catch (err) {
    logger.error('[Switches] getPortSecurity error:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// ─── GET /switches/:id/ports/:ifIndex/connected ─────────────────────────────
const getPortConnected = async (req, res) => {
  const { id, ifIndex } = req.params;
  const idx = Number(ifIndex);
  try {
    const sw = await pool.query('SELECT ip_address, snmp_community, snmp_port, name FROM switches WHERE id=$1', [id]);
    if (!sw.rows.length) return res.status(404).json({ error: 'Switch not found' });
    const { ip_address, snmp_community, snmp_port, name } = sw.rows[0];

    // 1. Fetch live MAC table and filter by this port's ifIndex
    const allMacs = await snmpGetMacTable(ip_address, snmp_community, snmp_port || 161);
    const portMacs = allMacs.filter(m => m.ifIndex === idx);

    // 2. Enrich with network_ips (MAC → IP, hostname, assigned_to, department)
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
      const mac = r.mac_address.toLowerCase().replace(/-/g, ':');
      ipMap[mac] = { ip: r.ip_address, hostname: r.hostname, assignedTo: r.assigned_to, department: r.department, employeeName: r.employee_name };
    }

    const devices = portMacs.map(m => {
      const info = ipMap[m.mac] || {};
      return {
        mac: m.mac,
        vlan: m.vlan,
        status: m.status,
        ip: info.ip || null,
        hostname: info.hostname || null,
        assignedTo: info.assignedTo || null,
        department: info.department || null,
        employeeName: info.employeeName || null,
      };
    });

    // 3. LLDP/CDP neighbor on this port
    const allNeighbors = await snmpGetNeighbors(ip_address, snmp_community, snmp_port || 161);
    const portNeighbors = allNeighbors.filter(n => n.localIfIndex === idx);

    // Resolve neighbor to known switch
    const { rows: allSw } = await pool.query('SELECT id, name, ip_address, sys_name FROM switches');
    const swByName = {};
    const swByIp = {};
    for (const s of allSw) {
      if (s.sys_name) swByName[s.sys_name.toLowerCase()] = s;
      if (s.ip_address) swByIp[s.ip_address] = s;
    }

    const neighbors = portNeighbors.map(n => {
      const rDev = n.remoteDevice.toLowerCase().split('.')[0];
      const matched = swByName[rDev] || swByIp[n.remoteIp] || null;
      return {
        remoteDevice: n.remoteDevice,
        remotePort: n.remotePort,
        remotePlatform: n.remotePlatform,
        remoteIp: n.remoteIp,
        protocol: n.protocol,
        knownSwitch: matched ? { id: matched.id, name: matched.name } : null,
      };
    });

    // 4. Port info from DB
    const { rows: portRows } = await pool.query(
      'SELECT if_name, if_alias, if_speed_mbps, if_oper_status, if_admin_status FROM switch_ports WHERE switch_id=$1 AND if_index=$2',
      [id, idx]
    );
    const portInfo = portRows[0] || {};

    res.json({
      switchName: name,
      ifIndex: idx,
      portInfo,
      devices,
      neighbors,
      totalMacs: devices.length,
    });
  } catch (err) {
    logger.error('[Switches] getPortConnected error:', err.message);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getAll, getStats, getAlerts, resolveAlert, resolveAllAlerts,
  getSwitchPorts, testConnection, pollNow, createSwitch, updateSwitch, deleteSwitch,
  getDashboard, getTrafficHistory, getMacTableCtrl, getNeighborsCtrl, getTopology,
  getNotifySettings, updateNotifySettings, testTelegram,
  getVlansCtrl, getVlanOverview, getPoeCtrl, getHealthCtrl, getHealthOverview,
  getStpCtrl, getPortUtilization, getAvailability, getPortSecurityCtrl,
  getPortConnected,
};