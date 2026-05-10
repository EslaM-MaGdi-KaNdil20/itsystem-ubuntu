const pool = require('../config/database');
const { logActivity, ACTIONS, ENTITIES } = require('./activityLogController');
const logger = require('../utils/logger');
const dns = require('dns');

// Build a DNS resolver that targets the AD domain controller directly
function buildADResolver(serverUrl) {
  try {
    if (!serverUrl) return dns.promises;
    // serverUrl may be plain IP, hostname, or ldap(s)://host format
    const host = serverUrl.replace(/^ldaps?:\/\//, '').split(':')[0].trim();
    if (!host) return dns.promises;
    const resolver = new dns.Resolver();
    resolver.setServers([host]);
    return resolver;
  } catch (_) {
    return dns.promises;
  }
}

// ── helpers ──────────────────────────────────────────────────────────────────
const BASE_SELECT = `
  SELECT
    n.*,
    e.full_name  AS employee_name,
    e.email      AS employee_email,
    d.name       AS department_name,
    ac.computer_name, ac.os, ac.computer_type,
    ac.managed_by_name AS ad_managed_by,
    ac.managed_by_department AS ad_managed_dept,
    ac.is_active AS ad_is_active,
    ac.last_logon AS ad_last_logon,
    ac.model AS ad_model, ac.manufacturer AS ad_manufacturer
  FROM network_ips n
  LEFT JOIN employees    e  ON e.id  = n.employee_id
  LEFT JOIN departments  d  ON d.id  = n.department_id
  LEFT JOIN ad_computers_cache ac ON ac.id = n.ad_computer_id
`;

// ── getAllIPs ─────────────────────────────────────────────────────────────────
exports.getAllIPs = async (req, res) => {
  try {
    const { status, device_type, subnet, vlan, search, ad_synced } = req.query;

    let where = 'WHERE 1=1';
    const params = [];

    if (status)      { params.push(status);      where += ` AND n.status = $${params.length}`; }
    if (device_type) { params.push(device_type); where += ` AND n.device_type = $${params.length}`; }
    if (vlan)        { params.push(vlan);         where += ` AND n.vlan = $${params.length}`; }
    if (ad_synced === 'true')  where += ' AND n.is_ad_synced = true';
    if (ad_synced === 'false') where += ' AND (n.is_ad_synced = false OR n.is_ad_synced IS NULL)';

    if (subnet) {
      // Filter by subnet prefix (e.g. "10.1.0")
      params.push(`${subnet}.%`);
      where += ` AND n.ip_address LIKE $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const i = params.length;
      where += ` AND (n.ip_address ILIKE $${i} OR n.hostname ILIKE $${i} OR n.assigned_to ILIKE $${i} OR n.ad_username ILIKE $${i} OR e.full_name ILIKE $${i} OR ac.computer_name ILIKE $${i})`;
    }

    const result = await pool.query(
      `${BASE_SELECT} ${where} ORDER BY inet(SPLIT_PART(n.ip_address,'/',1)) ASC`,
      params
    );
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching IPs:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب عناوين IP' });
  }
};

// ── getIPById ─────────────────────────────────────────────────────────────────
exports.getIPById = async (req, res) => {
  try {
    const result = await pool.query(`${BASE_SELECT} WHERE n.id = $1`, [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'عنوان IP غير موجود' });
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Error fetching IP:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب عنوان IP' });
  }
};

// ── createIP ──────────────────────────────────────────────────────────────────
exports.createIP = async (req, res) => {
  try {
    const {
      ip_address, subnet_mask, gateway, vlan, mac_address, device_type,
      assigned_to, location, notes, status,
      hostname, employee_id, department_id, ad_username, os,
    } = req.body;

    const exists = await pool.query('SELECT id FROM network_ips WHERE ip_address = $1', [ip_address]);
    if (exists.rows.length) return res.status(400).json({ error: 'عنوان IP موجود بالفعل' });

    const result = await pool.query(`
      INSERT INTO network_ips (
        ip_address, subnet_mask, gateway, vlan, mac_address, device_type,
        assigned_to, location, notes, status,
        hostname, employee_id, department_id, ad_username, os, is_ad_synced
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,false)
      RETURNING *
    `, [
      ip_address, subnet_mask, gateway, vlan, mac_address, device_type,
      assigned_to, location, notes, status || 'available',
      hostname || null, employee_id || null, department_id || null, ad_username || null, os || null,
    ]);

    logActivity(req, ACTIONS.CREATE, ENTITIES.NETWORK_IP, result.rows[0].id,
      ip_address, `تم إضافة عنوان IP جديد: ${ip_address}`);

    res.status(201).json({ message: 'تم إضافة عنوان IP بنجاح', ip: result.rows[0] });
  } catch (error) {
    logger.error('Error creating IP:', error);
    res.status(500).json({ error: 'حدث خطأ في إضافة عنوان IP' });
  }
};

// ── updateIP ──────────────────────────────────────────────────────────────────
exports.updateIP = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      ip_address, subnet_mask, gateway, vlan, mac_address, device_type,
      assigned_to, location, notes, status,
      hostname, employee_id, department_id, ad_username, os,
    } = req.body;

    const result = await pool.query(`
      UPDATE network_ips SET
        ip_address   = COALESCE($1,  ip_address),
        subnet_mask  = COALESCE($2,  subnet_mask),
        gateway      = COALESCE($3,  gateway),
        vlan         = COALESCE($4,  vlan),
        mac_address  = COALESCE($5,  mac_address),
        device_type  = COALESCE($6,  device_type),
        assigned_to  = COALESCE($7,  assigned_to),
        location     = COALESCE($8,  location),
        notes        = COALESCE($9,  notes),
        status       = COALESCE($10, status),
        hostname     = COALESCE($11, hostname),
        employee_id  = $12,
        department_id= $13,
        ad_username  = COALESCE($14, ad_username),
        os           = COALESCE($15, os),
        updated_at   = CURRENT_TIMESTAMP
      WHERE id = $16
      RETURNING *
    `, [
      ip_address, subnet_mask, gateway, vlan, mac_address, device_type,
      assigned_to, location, notes, status,
      hostname, employee_id || null, department_id || null, ad_username, os, id,
    ]);

    if (!result.rows.length) return res.status(404).json({ error: 'عنوان IP غير موجود' });

    logActivity(req, ACTIONS.UPDATE, ENTITIES.NETWORK_IP, id,
      result.rows[0].ip_address, `تم تحديث عنوان IP: ${result.rows[0].ip_address}`);

    res.json({ message: 'تم تحديث عنوان IP بنجاح', ip: result.rows[0] });
  } catch (error) {
    logger.error('Error updating IP:', error);
    res.status(500).json({ error: 'حدث خطأ في تحديث عنوان IP' });
  }
};

// ── deleteIP ──────────────────────────────────────────────────────────────────
exports.deleteIP = async (req, res) => {
  try {
    const { id } = req.params;
    const ip = await pool.query('SELECT ip_address FROM network_ips WHERE id = $1', [id]);
    const ipAddr = ip.rows[0]?.ip_address || `IP #${id}`;
    await pool.query('DELETE FROM network_ips WHERE id = $1', [id]);
    logActivity(req, ACTIONS.DELETE, ENTITIES.NETWORK_IP, id, ipAddr, `تم حذف عنوان IP: ${ipAddr}`);
    res.json({ message: 'تم حذف عنوان IP بنجاح' });
  } catch (error) {
    logger.error('Error deleting IP:', error);
    res.status(500).json({ error: 'حدث خطأ في حذف عنوان IP' });
  }
};

// ── getIPStats ────────────────────────────────────────────────────────────────
exports.getIPStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)::int                                              AS total_ips,
        COUNT(*) FILTER (WHERE status = 'available')::int         AS available_ips,
        COUNT(*) FILTER (WHERE status = 'active')::int            AS active_ips,
        COUNT(*) FILTER (WHERE status = 'reserved')::int          AS reserved_ips,
        COUNT(*) FILTER (WHERE status = 'inactive')::int          AS inactive_ips,
        COUNT(*) FILTER (WHERE is_ad_synced = true)::int          AS ad_synced_ips,
        COUNT(DISTINCT vlan) FILTER (WHERE vlan IS NOT NULL)::int AS vlans_count,
        COUNT(DISTINCT subnet_mask)::int                          AS subnets_count
      FROM network_ips
    `);

    const subnets = await pool.query(`
      SELECT DISTINCT
        CONCAT(
          SPLIT_PART(ip_address,'.',1),'.',
          SPLIT_PART(ip_address,'.',2),'.',
          SPLIT_PART(ip_address,'.',3)
        ) AS subnet,
        COUNT(*)::int AS count,
        COUNT(*) FILTER (WHERE status='active')::int   AS active,
        COUNT(*) FILTER (WHERE status='available')::int AS available,
        COUNT(*) FILTER (WHERE status='reserved')::int  AS reserved
      FROM network_ips
      GROUP BY subnet
      ORDER BY subnet
    `);

    const vlans = await pool.query(`
      SELECT vlan, COUNT(*)::int AS count
      FROM network_ips WHERE vlan IS NOT NULL AND vlan != ''
      GROUP BY vlan ORDER BY count DESC
    `);

    res.json({ ...result.rows[0], subnets: subnets.rows, vlans: vlans.rows });
  } catch (error) {
    logger.error('Error fetching IP stats:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب الإحصائيات' });
  }
};

// ── getADPreview ──────────────────────────────────────────────────────────────
// Shows what computers from AD cache can be imported into network_ips
exports.getADPreview = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        ac.id          AS ad_computer_id,
        ac.computer_name,
        ac.ip_address,
        ac.mac_address,
        ac.dns_name    AS hostname,
        ac.os,
        ac.computer_type,
        ac.managed_by_name AS assigned_to,
        ac.managed_by_username AS ad_username,
        ac.managed_by_department AS department_name,
        ac.ou,
        ac.is_active,
        ac.last_logon,
        n.id           AS existing_network_ip_id,
        n.status       AS existing_status
      FROM ad_computers_cache ac
      LEFT JOIN network_ips n ON n.ip_address = ac.ip_address
      WHERE ac.ip_address IS NOT NULL AND ac.ip_address != ''
      ORDER BY ac.ip_address
    `);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error getting AD preview:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب بيانات الدومين' });
  }
};

// ── syncFromAD ────────────────────────────────────────────────────────────────
// Import/update IPs from AD computers cache
exports.syncFromAD = async (req, res) => {
  // accept optional array of ad_computer_ids to import selectively
  const { ids } = req.body; // if null → import all with IPs

  try {
    // Check if cache has any data at all
    const cacheCount = await pool.query('SELECT COUNT(*) FROM ad_computers_cache');
    if (parseInt(cacheCount.rows[0].count) === 0) {
      return res.status(400).json({
        error: 'لا توجد بيانات كمبيوترات. يرجى الذهاب إلى صفحة AD Computers أولاً والضغط على "مزامنة من الدومين" لجلب الكمبيوترات، ثم العودة هنا.'
      });
    }

    // Get AD config to use its server as DNS resolver
    const adConfigRes = await pool.query('SELECT server_url FROM ad_config WHERE id = 1');
    const adUrl = adConfigRes.rows[0]?.server_url || '';
    const resolver = buildADResolver(adUrl);

    // Get all computers (with or without IP) to try DNS resolution
    const query = ids?.length
      ? `SELECT * FROM ad_computers_cache WHERE id = ANY($1)`
      : `SELECT * FROM ad_computers_cache`;
    const params = ids?.length ? [ids] : [];
    const computers = await pool.query(query, params);

    // For computers without IP, try DNS resolution via dns_name using AD server
    const resolvedComputers = await Promise.all(
      computers.rows.map(async (comp) => {
        if (comp.ip_address) return comp;
        if (!comp.dns_name) return null; // no way to resolve
        try {
          const addrs = await resolver.resolve4(comp.dns_name);
          if (addrs && addrs.length) return { ...comp, ip_address: addrs[0] };
          return null;
        } catch (_) {
          return null; // DNS lookup failed
        }
      })
    );

    const validComputers = resolvedComputers.filter(c => c && c.ip_address);

    let imported = 0, updated = 0, skipped = 0;
    const errors = [];

    for (const comp of validComputers) {
      try {
        // Find department by managed_by_department name
        let dept_id = null;
        if (comp.managed_by_department) {
          const deptRes = await pool.query(
            'SELECT id FROM departments WHERE name ILIKE $1 LIMIT 1',
            [comp.managed_by_department]
          );
          if (deptRes.rows.length) dept_id = deptRes.rows[0].id;
        }

        // Find employee by managed_by_username or name
        let emp_id = null;
        if (comp.managed_by_username) {
          const empRes = await pool.query(
            `SELECT e.id FROM employees e
             LEFT JOIN users u ON u.email = e.email
             WHERE u.username ILIKE $1 OR e.email ILIKE $1 LIMIT 1`,
            [comp.managed_by_username]
          );
          if (empRes.rows.length) emp_id = empRes.rows[0].id;
        }

        // Determine device type
        const device_type = comp.computer_type === 'server' ? 'Server'
                          : comp.computer_type === 'domain_controller' ? 'Domain Controller'
                          : 'Workstation';

        const existing = await pool.query(
          'SELECT id FROM network_ips WHERE ip_address = $1', [comp.ip_address]
        );

        if (existing.rows.length) {
          // Update existing
          await pool.query(`
            UPDATE network_ips SET
              hostname      = $1, mac_address = $2, device_type   = $3,
              assigned_to   = $4, os          = $5, ad_username   = $6,
              ad_computer_id= $7, employee_id = $8, department_id = $9,
              is_ad_synced  = true, last_seen = NOW(), updated_at  = NOW(),
              status = CASE WHEN status = 'available' THEN 'active' ELSE status END
            WHERE ip_address = $10
          `, [
            comp.dns_name || comp.computer_name,
            comp.mac_address,
            device_type,
            comp.managed_by_name || comp.computer_name,
            comp.os,
            comp.managed_by_username,
            comp.id,
            emp_id,
            dept_id,
            comp.ip_address,
          ]);
          updated++;
        } else {
          // Insert new
          await pool.query(`
            INSERT INTO network_ips (
              ip_address, hostname, mac_address, device_type,
              assigned_to, os, ad_username, ad_computer_id,
              employee_id, department_id, is_ad_synced, last_seen,
              status
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true,NOW(),'active')
          `, [
            comp.ip_address,
            comp.dns_name || comp.computer_name,
            comp.mac_address,
            device_type,
            comp.managed_by_name || comp.computer_name,
            comp.os,
            comp.managed_by_username,
            comp.id,
            emp_id,
            dept_id,
          ]);
          imported++;
        }
      } catch (rowErr) {
        errors.push(`${comp.ip_address}: ${rowErr.message}`);
        skipped++;
      }
    }

    logActivity(req, ACTIONS.CREATE, ENTITIES.NETWORK_IP, null,
      'AD Sync', `مزامنة IPs من AD: ${imported} جديد، ${updated} محدث، ${skipped} خطأ`);

    logger.info(`AD IP Sync: imported=${imported} updated=${updated} skipped=${skipped}`);
    res.json({ imported, updated, skipped, errors: errors.slice(0, 10) });
  } catch (error) {
    logger.error('Error syncing from AD:', error);
    res.status(500).json({ error: 'حدث خطأ في المزامنة مع الدومين' });
  }
};
