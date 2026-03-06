const pool = require('../config/database');
const { logActivity, ACTIONS, ENTITIES } = require('./activityLogController');
const { encrypt, decrypt } = require('../utils/encryption');
const logger = require('../utils/logger');

// Get all servers
exports.getAllServers = async (req, res) => {
  try {
    const { status, server_type } = req.query;
    
    let query = 'SELECT * FROM servers WHERE deleted_at IS NULL';
    const params = [];
    
    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }
    if (server_type) {
      params.push(server_type);
      query += ` AND server_type = $${params.length}`;
    }
    
    query += ' ORDER BY name ASC';
    
    const result = await pool.query(query, params);
    
    // Decrypt sensitive fields
    result.rows.forEach(row => {
      row.password_encrypted = decrypt(row.password_encrypted);
      row.ssh_key = decrypt(row.ssh_key);
    });
    
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching servers:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب السيرفرات' });
  }
};

// Get server by ID
exports.getServerById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM servers WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'السيرفر غير موجود' });
    }
    
    // Decrypt sensitive fields
    result.rows[0].password_encrypted = decrypt(result.rows[0].password_encrypted);
    result.rows[0].ssh_key = decrypt(result.rows[0].ssh_key);
    
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Error fetching server:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب السيرفر' });
  }
};

// Create server
exports.createServer = async (req, res) => {
  try {
    const {
      name, hostname, public_ip, private_ip, ssh_port, server_type, provider,
      location, os, cpu, ram, storage, username, password_encrypted, password, ssh_key, notes, status
    } = req.body;
    const finalPassword = password_encrypted || password || null;
    
    const result = await pool.query(`
      INSERT INTO servers (
        name, hostname, public_ip, private_ip, ssh_port, server_type, provider,
        location, os, cpu, ram, storage, username, password_encrypted, ssh_key, notes, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING *
    `, [
      name, hostname, public_ip, private_ip, ssh_port || 22, server_type, provider,
      location, os, cpu, ram, storage, username, encrypt(finalPassword), encrypt(ssh_key), notes, status || 'active'
    ]);
    
    res.status(201).json({
      message: 'تم إضافة السيرفر بنجاح',
      server: result.rows[0]
    });
    
    // Log activity
    logActivity(req, ACTIONS.CREATE, ENTITIES.SERVER, result.rows[0].id, 
      name, `تم إضافة سيرفر جديد: ${name} (${public_ip || hostname})`);
  } catch (error) {
    logger.error('Error creating server:', error);
    res.status(500).json({ error: 'حدث خطأ في إضافة السيرفر' });
  }
};

// Update server
exports.updateServer = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name, hostname, public_ip, private_ip, ssh_port, server_type, provider,
      location, os, cpu, ram, storage, username, password_encrypted, password, ssh_key, notes, status
    } = req.body;
    const finalPassword = password_encrypted || password || null;
    
    const result = await pool.query(`
      UPDATE servers SET
        name = COALESCE($1, name),
        hostname = COALESCE($2, hostname),
        public_ip = COALESCE($3, public_ip),
        private_ip = COALESCE($4, private_ip),
        ssh_port = COALESCE($5, ssh_port),
        server_type = COALESCE($6, server_type),
        provider = COALESCE($7, provider),
        location = COALESCE($8, location),
        os = COALESCE($9, os),
        cpu = COALESCE($10, cpu),
        ram = COALESCE($11, ram),
        storage = COALESCE($12, storage),
        username = COALESCE($13, username),
        password_encrypted = COALESCE($14, password_encrypted),
        ssh_key = COALESCE($15, ssh_key),
        notes = COALESCE($16, notes),
        status = COALESCE($17, status),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $18
      RETURNING *
    `, [name, hostname, public_ip, private_ip, ssh_port, server_type, provider,
        location, os, cpu, ram, storage, username, encrypt(finalPassword), encrypt(ssh_key), notes, status, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'السيرفر غير موجود' });
    }
    
    // Log activity
    logActivity(req, ACTIONS.UPDATE, ENTITIES.SERVER, id, 
      result.rows[0].name, `تم تحديث السيرفر: ${result.rows[0].name}`);
    
    res.json({ message: 'تم تحديث السيرفر بنجاح', server: result.rows[0] });
  } catch (error) {
    logger.error('Error updating server:', error);
    res.status(500).json({ error: 'حدث خطأ في تحديث السيرفر' });
  }
};

// Delete server (soft delete)
exports.deleteServer = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get server name before delete
    const server = await pool.query('SELECT name FROM servers WHERE id = $1', [id]);
    const serverName = server.rows[0]?.name || `سيرفر #${id}`;
    
    await pool.query('UPDATE servers SET deleted_at = NOW() WHERE id = $1', [id]);
    
    // Log activity
    logActivity(req, ACTIONS.DELETE, ENTITIES.SERVER, id, 
      serverName, `تم حذف السيرفر: ${serverName}`);
    
    res.json({ message: 'تم حذف السيرفر بنجاح' });
  } catch (error) {
    logger.error('Error deleting server:', error);
    res.status(500).json({ error: 'حدث خطأ في حذف السيرفر' });
  }
};

// Get server stats
exports.getServerStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) as total_servers,
        COUNT(*) FILTER (WHERE status = 'active') as active_servers,
        COUNT(*) FILTER (WHERE status = 'maintenance') as maintenance_servers,
        COUNT(*) FILTER (WHERE status = 'offline') as offline_servers,
        COUNT(DISTINCT server_type) as server_types,
        COUNT(DISTINCT provider) as providers_count
      FROM servers
    `);
    
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Error fetching server stats:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب الإحصائيات' });
  }
};


// Import servers from Proxmox VMs
exports.importFromProxmox = async (req, res) => {
  try {
    const { guests } = req.body;
    if (!guests || !Array.isArray(guests) || guests.length === 0) {
      return res.status(400).json({ error: 'No guests to import' });
    }

    let imported = 0;
    let skipped = 0;

    for (const guest of guests) {
      const existing = await pool.query(
        'SELECT id FROM servers WHERE proxmox_vmid = $1 AND proxmox_node = $2',
        [guest.vmid, guest.node]
      );

      if (existing.rows.length > 0) {
        skipped++;
        continue;
      }

      const serverType = guest.type === 'qemu' ? 'virtual' : 'container';
      const status = guest.status === 'running' ? 'active' : guest.status === 'stopped' ? 'inactive' : 'maintenance';
      const cpu = guest.maxcpu ? guest.maxcpu + ' vCPU' : null;
      const ram = guest.maxmem ? Math.round(guest.maxmem / 1073741824) + ' GB' : null;
      const storage = guest.maxdisk ? Math.round(guest.maxdisk / 1073741824) + ' GB' : null;

      await pool.query(
        `INSERT INTO servers (name, server_type, provider, location, cpu, ram, storage, status, proxmox_vmid, proxmox_node)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [guest.name, serverType, 'Proxmox VE', 'Node: ' + guest.node, cpu, ram, storage, status, guest.vmid, guest.node]
      );

      await logActivity(req.user?.id, ACTIONS.CREATE, ENTITIES.SERVER, null, { name: guest.name, source: 'proxmox_import' });
      imported++;
    }

    res.json({ success: true, imported, skipped });
  } catch (error) {
    logger.error('Error importing from Proxmox:', error);
    res.status(500).json({ error: 'Import error' });
  }
};

// ── Remote Access Logs ──

// Get access logs for a server
exports.getAccessLogs = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT l.*, s.name as server_name
      FROM server_remote_access_logs l
      JOIN servers s ON s.id = l.server_id
      WHERE l.server_id = $1
      ORDER BY l.access_start DESC
      LIMIT 100
    `, [id]);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching access logs:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب السجل' });
  }
};

// Add access log entry
exports.addAccessLog = async (req, res) => {
  try {
    const { id } = req.params;
    const { access_type, access_start, access_end, purpose, status, notes } = req.body;

    // Auto-fill accessed_by from token
    const accessed_by = req.user?.name || req.user?.email || req.user?.username || 'Unknown';
    const user_id = req.user?.id || null;

    // Calculate duration if both times provided
    let duration_minutes = null;
    if (access_start && access_end) {
      const start = new Date(access_start);
      const end = new Date(access_end);
      duration_minutes = Math.round((end - start) / 60000);
      if (duration_minutes < 0) duration_minutes = null;
    }

    const result = await pool.query(`
      INSERT INTO server_remote_access_logs
        (server_id, accessed_by, user_id, access_type, access_start, access_end, duration_minutes, purpose, status, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      id, accessed_by, user_id,
      access_type || 'SSH',
      access_start || new Date(),
      access_end || null,
      duration_minutes,
      purpose || null,
      status || 'success',
      notes || null
    ]);

    logActivity(req, ACTIONS.CREATE, ENTITIES.SERVER, id,
      accessed_by, `وصول عن بعد للسيرفر #${id} عبر ${access_type || 'SSH'}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error('Error adding access log:', error);
    res.status(500).json({ error: 'حدث خطأ في إضافة السجل' });
  }
};

// Update access log (e.g. set end time)
exports.updateAccessLog = async (req, res) => {
  try {
    const { id, logId } = req.params;
    const { access_end, purpose, status, notes } = req.body;

    // Recalculate duration
    const existing = await pool.query('SELECT access_start FROM server_remote_access_logs WHERE id=$1 AND server_id=$2', [logId, id]);
    if (existing.rows.length === 0) return res.status(404).json({ error: 'السجل غير موجود' });

    let duration_minutes = null;
    if (access_end && existing.rows[0].access_start) {
      duration_minutes = Math.round((new Date(access_end) - new Date(existing.rows[0].access_start)) / 60000);
      if (duration_minutes < 0) duration_minutes = null;
    }

    const result = await pool.query(`
      UPDATE server_remote_access_logs SET
        access_end = COALESCE($1, access_end),
        duration_minutes = COALESCE($2, duration_minutes),
        purpose = COALESCE($3, purpose),
        status = COALESCE($4, status),
        notes = COALESCE($5, notes)
      WHERE id = $6 AND server_id = $7
      RETURNING *
    `, [access_end || null, duration_minutes, purpose || null, status || null, notes || null, logId, id]);

    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Error updating access log:', error);
    res.status(500).json({ error: 'حدث خطأ في تحديث السجل' });
  }
};

// Delete access log
exports.deleteAccessLog = async (req, res) => {
  try {
    const { id, logId } = req.params;
    await pool.query('DELETE FROM server_remote_access_logs WHERE id=$1 AND server_id=$2', [logId, id]);
    res.json({ message: 'تم الحذف' });
  } catch (error) {
    logger.error('Error deleting access log:', error);
    res.status(500).json({ error: 'حدث خطأ في الحذف' });
  }
};

// ── Hardware Health Monitoring ──

// GET /api/servers/:id/health — returns latest stats (live from Proxmox if linked, else from DB)
exports.getServerHealth = async (req, res) => {
  try {
    const { id } = req.params;

    // Get server info
    const serverResult = await pool.query('SELECT * FROM servers WHERE id = $1', [id]);
    if (serverResult.rows.length === 0) return res.status(404).json({ error: 'السيرفر غير موجود' });
    const server = serverResult.rows[0];

    // If server has proxmox_vmid → fetch live from Proxmox
    if (server.proxmox_vmid && server.proxmox_node) {
      try {
        const ProxmoxService = require('../services/proxmoxService');
        const cfgResult = await pool.query('SELECT * FROM proxmox_config WHERE is_active = true LIMIT 1');
        if (cfgResult.rows.length > 0) {
          const cfg = cfgResult.rows[0];
          const svc = new ProxmoxService(cfg);
          // Try QEMU first, then LXC
          let stats = await svc.getGuestHealthStats(server.proxmox_node, server.proxmox_vmid, 'qemu');
          if (!stats) stats = await svc.getGuestHealthStats(server.proxmox_node, server.proxmox_vmid, 'lxc');
          if (stats) {
            // Cache snapshot
            await pool.query(`
              INSERT INTO server_health_snapshots
                (server_id, cpu_percent, ram_total_gb, ram_used_gb, ram_percent, disk_total_gb, disk_used_gb, disk_percent, uptime_seconds, source)
              VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'proxmox')
            `, [id, stats.cpu_percent, stats.ram_total_gb, stats.ram_used_gb, stats.ram_percent,
                stats.disk_total_gb, stats.disk_used_gb, stats.disk_percent, stats.uptime_seconds]);
            return res.json({ ...stats, recorded_at: new Date(), server_name: server.name });
          }
        }
      } catch (proxErr) {
        logger.error('Proxmox health fetch error:', proxErr.message);
      }
    }

    // Fallback: latest snapshot from DB
    const snap = await pool.query(`
      SELECT * FROM server_health_snapshots WHERE server_id=$1 ORDER BY recorded_at DESC LIMIT 1
    `, [id]);
    if (snap.rows.length > 0) {
      return res.json({ ...snap.rows[0], server_name: server.name });
    }

    res.json({ server_name: server.name, no_data: true });
  } catch (error) {
    logger.error('Error fetching server health:', error);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// GET /api/servers/:id/health/history — last 48 snapshots for mini-chart
exports.getServerHealthHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT cpu_percent, ram_percent, disk_percent, recorded_at, source
      FROM server_health_snapshots
      WHERE server_id = $1
      ORDER BY recorded_at DESC
      LIMIT 48
    `, [id]);
    res.json(result.rows.reverse());
  } catch (error) {
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// POST /api/servers/health/agent — agent pushes stats (auth by X-Agent-Key or token)
exports.agentPushHealth = async (req, res) => {
  try {
    // Accept agent key OR normal JWT (handled in route)
    const { server_id, cpu_percent, ram_total_gb, ram_used_gb, ram_percent,
            disk_total_gb, disk_used_gb, disk_percent, uptime_seconds, load_avg } = req.body;

    if (!server_id) return res.status(400).json({ error: 'server_id مطلوب' });

    const serverCheck = await pool.query('SELECT id FROM servers WHERE id=$1', [server_id]);
    if (serverCheck.rows.length === 0) return res.status(404).json({ error: 'السيرفر غير موجود' });

    await pool.query(`
      INSERT INTO server_health_snapshots
        (server_id, cpu_percent, ram_total_gb, ram_used_gb, ram_percent,
         disk_total_gb, disk_used_gb, disk_percent, uptime_seconds, load_avg, source)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'agent')
    `, [server_id, cpu_percent || null, ram_total_gb || null, ram_used_gb || null,
        ram_percent || null, disk_total_gb || null, disk_used_gb || null,
        disk_percent || null, uptime_seconds || null, load_avg || null]);

    // Prune old snapshots (keep last 1000 per server)
    await pool.query(`
      DELETE FROM server_health_snapshots WHERE server_id=$1
      AND id NOT IN (SELECT id FROM server_health_snapshots WHERE server_id=$1 ORDER BY recorded_at DESC LIMIT 1000)
    `, [server_id]);

    res.json({ ok: true });
  } catch (error) {
    logger.error('Agent health push error:', error);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// GET /api/servers/health/agent-script — returns bash/PowerShell script for agent setup
exports.getAgentScript = async (req, res) => {
  try {
    const { server_id, type = 'bash' } = req.query;
    const serverUrl = `${req.protocol}://${req.get('host')}`;
    const agentKey = process.env.AGENT_KEY || process.env.JWT_SECRET?.slice(0, 32) || 'change-me';

    if (type === 'powershell') {
      const script = `# IT System Health Agent - PowerShell (Windows)
# Run as scheduled task every 5 minutes
$ServerUrl = "${serverUrl}"
$AgentKey  = "${agentKey}"
$ServerId  = ${server_id || 'YOUR_SERVER_ID'}

$cpu = (Get-WmiObject Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average
$os  = Get-WmiObject Win32_OperatingSystem
$ramTotalGB  = [math]::Round($os.TotalVisibleMemorySize / 1MB, 2)
$ramFreeGB   = [math]::Round($os.FreePhysicalMemory / 1MB, 2)
$ramUsedGB   = [math]::Round($ramTotalGB - $ramFreeGB, 2)
$ramPct      = [math]::Round(($ramUsedGB / $ramTotalGB) * 100, 1)
$disk        = Get-WmiObject Win32_LogicalDisk -Filter "DeviceID='C:'"
$diskTotalGB = [math]::Round($disk.Size / 1GB, 2)
$diskUsedGB  = [math]::Round(($disk.Size - $disk.FreeSpace) / 1GB, 2)
$diskPct     = [math]::Round(($diskUsedGB / $diskTotalGB) * 100, 1)
$uptime      = (Get-Date) - (gcim Win32_OperatingSystem).LastBootUpTime
$uptimeSec   = [int]$uptime.TotalSeconds

$body = @{ server_id=$ServerId; cpu_percent=$cpu; ram_total_gb=$ramTotalGB; ram_used_gb=$ramUsedGB; ram_percent=$ramPct; disk_total_gb=$diskTotalGB; disk_used_gb=$diskUsedGB; disk_percent=$diskPct; uptime_seconds=$uptimeSec } | ConvertTo-Json
try { Invoke-RestMethod -Uri "$ServerUrl/api/servers/health/agent" -Method POST -Headers @{"X-Agent-Key"=$AgentKey;"Content-Type"="application/json"} -Body $body -TimeoutSec 15 | Out-Null } catch {}`;
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', 'attachment; filename="health-agent.ps1"');
      return res.send(script);
    }

    // bash script (Linux)
    const script = `#!/bin/bash
# IT System Health Agent - Bash (Linux)
# Add to crontab: */5 * * * * /opt/health-agent.sh
SERVER_URL="${serverUrl}"
AGENT_KEY="${agentKey}"
SERVER_ID=${server_id || 'YOUR_SERVER_ID'}

CPU=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d. -f1 2>/dev/null || echo 0)
RAM_TOTAL=$(awk '/MemTotal/{print $2}' /proc/meminfo)
RAM_FREE=$(awk '/MemAvailable/{print $2}' /proc/meminfo)
RAM_USED=$((RAM_TOTAL-RAM_FREE))
RAM_TOTAL_GB=$(echo "scale=2; $RAM_TOTAL/1048576" | bc)
RAM_USED_GB=$(echo "scale=2; $RAM_USED/1048576" | bc)
RAM_PCT=$(echo "scale=1; $RAM_USED*100/$RAM_TOTAL" | bc)
DISK=$(df / | awk 'NR==2{print $2,$3,$5}')
DISK_TOTAL_GB=$(echo "$DISK" | awk '{printf "%.2f", $1/1048576}')
DISK_USED_GB=$(echo "$DISK" | awk '{printf "%.2f", $2/1048576}')
DISK_PCT=$(echo "$DISK" | awk '{print $3}' | tr -d '%')
UPTIME=$(cat /proc/uptime | awk '{print int($1)}')
LOAD=$(cat /proc/loadavg | awk '{print $1","$2","$3}')

curl -s -X POST "$SERVER_URL/api/servers/health/agent" \\
  -H "X-Agent-Key: $AGENT_KEY" \\
  -H "Content-Type: application/json" \\
  -d "{\\\"server_id\\\":$SERVER_ID,\\\"cpu_percent\\\":$CPU,\\\"ram_total_gb\\\":$RAM_TOTAL_GB,\\\"ram_used_gb\\\":$RAM_USED_GB,\\\"ram_percent\\\":$RAM_PCT,\\\"disk_total_gb\\\":$DISK_TOTAL_GB,\\\"disk_used_gb\\\":$DISK_USED_GB,\\\"disk_percent\\\":$DISK_PCT,\\\"uptime_seconds\\\":$UPTIME,\\\"load_avg\\\":\\\"$LOAD\\\"}" >/dev/null 2>&1`;
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', 'attachment; filename="health-agent.sh"');
    return res.send(script);
  } catch (error) {
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// ── Health Alerts ──

// GET /api/servers/:id/alerts — all alerts for one server
exports.getServerAlerts = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolved } = req.query;
    let q = 'SELECT * FROM server_health_alerts WHERE server_id=$1';
    const params = [id];
    if (!resolved || resolved === 'false') {
      q += ' AND is_resolved=false';
    }
    q += ' ORDER BY created_at DESC LIMIT 100';
    const r = await pool.query(q, params);
    res.json(r.rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// GET /api/servers/alerts/all — all unresolved alerts across all servers (for badge)
exports.getAllAlerts = async (req, res) => {
  try {
    const r = await pool.query(`
      SELECT sha.*, s.name AS server_name
      FROM server_health_alerts sha
      JOIN servers s ON s.id = sha.server_id
      WHERE sha.is_resolved = false
      ORDER BY sha.created_at DESC
      LIMIT 200
    `);
    res.json(r.rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// GET /api/servers/alerts/unread-count
exports.getUnreadAlertsCount = async (req, res) => {
  try {
    const r = await pool.query(`SELECT COUNT(*) FROM server_health_alerts WHERE is_read=false AND is_resolved=false`);
    res.json({ count: parseInt(r.rows[0].count) });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// PUT /api/servers/alerts/:alertId/read — mark single alert read
exports.markAlertRead = async (req, res) => {
  try {
    await pool.query('UPDATE server_health_alerts SET is_read=true WHERE id=$1', [req.params.alertId]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// PUT /api/servers/alerts/read-all — mark all alerts read
exports.markAllAlertsRead = async (req, res) => {
  try {
    await pool.query('UPDATE server_health_alerts SET is_read=true WHERE is_read=false');
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// PUT /api/servers/alerts/:alertId/resolve — manually resolve alert
exports.resolveAlert = async (req, res) => {
  try {
    await pool.query(
      'UPDATE server_health_alerts SET is_resolved=true, resolved_at=NOW(), is_read=true WHERE id=$1',
      [req.params.alertId]
    );
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// POST /api/servers/health/check-now — manually trigger a health check (superadmin)
exports.triggerHealthCheck = async (req, res) => {
  try {
    const { runHealthCheck } = require('../jobs/healthMonitor');
    res.json({ ok: true, message: 'تم بدء الفحص اليدوي' });
    runHealthCheck(); // fire and forget
  } catch (e) { res.status(500).json({ error: e.message }); }
};
