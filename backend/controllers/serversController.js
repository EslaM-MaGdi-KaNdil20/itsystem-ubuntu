const pool = require('../config/database');
const { logActivity, ACTIONS, ENTITIES } = require('./activityLogController');

// Get all servers
exports.getAllServers = async (req, res) => {
  try {
    const { status, server_type } = req.query;
    
    let query = 'SELECT * FROM servers WHERE 1=1';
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
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching servers:', error);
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
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching server:', error);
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
      location, os, cpu, ram, storage, username, finalPassword, ssh_key, notes, status || 'active'
    ]);
    
    res.status(201).json({
      message: 'تم إضافة السيرفر بنجاح',
      server: result.rows[0]
    });
    
    // Log activity
    logActivity(req, ACTIONS.CREATE, ENTITIES.SERVER, result.rows[0].id, 
      name, `تم إضافة سيرفر جديد: ${name} (${public_ip || hostname})`);
  } catch (error) {
    console.error('Error creating server:', error);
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
        location, os, cpu, ram, storage, username, finalPassword, ssh_key, notes, status, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'السيرفر غير موجود' });
    }
    
    // Log activity
    logActivity(req, ACTIONS.UPDATE, ENTITIES.SERVER, id, 
      result.rows[0].name, `تم تحديث السيرفر: ${result.rows[0].name}`);
    
    res.json({ message: 'تم تحديث السيرفر بنجاح', server: result.rows[0] });
  } catch (error) {
    console.error('Error updating server:', error);
    res.status(500).json({ error: 'حدث خطأ في تحديث السيرفر' });
  }
};

// Delete server
exports.deleteServer = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get server name before delete
    const server = await pool.query('SELECT name FROM servers WHERE id = $1', [id]);
    const serverName = server.rows[0]?.name || `سيرفر #${id}`;
    
    await pool.query('DELETE FROM servers WHERE id = $1', [id]);
    
    // Log activity
    logActivity(req, ACTIONS.DELETE, ENTITIES.SERVER, id, 
      serverName, `تم حذف السيرفر: ${serverName}`);
    
    res.json({ message: 'تم حذف السيرفر بنجاح' });
  } catch (error) {
    console.error('Error deleting server:', error);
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
    console.error('Error fetching server stats:', error);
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
    console.error('Error importing from Proxmox:', error);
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
    console.error('Error fetching access logs:', error);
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
    console.error('Error adding access log:', error);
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
    console.error('Error updating access log:', error);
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
    console.error('Error deleting access log:', error);
    res.status(500).json({ error: 'حدث خطأ في الحذف' });
  }
};
