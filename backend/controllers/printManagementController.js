const pool = require('../config/database');
const { logActivity, ACTIONS } = require('./activityLogController');
const logger = require('../utils/logger');

// ─── Stats ──────────────────────────────────────────
exports.getStats = async (req, res) => {
  try {
    const printers = await pool.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'active')::int AS active,
        COUNT(*) FILTER (WHERE status = 'maintenance')::int AS maintenance,
        COUNT(*) FILTER (WHERE status = 'retired')::int AS retired,
        COUNT(*) FILTER (WHERE color_support = true)::int AS color_printers,
        COALESCE(SUM(total_pages_printed), 0)::bigint AS total_pages
      FROM printers
    `);
    const supplies = await pool.query(`
      SELECT 
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'low')::int AS low,
        COUNT(*) FILTER (WHERE status = 'critical')::int AS critical,
        COUNT(*) FILTER (WHERE status = 'empty')::int AS empty
      FROM printer_supplies
    `);
    const byType = await pool.query(`SELECT type AS printer_type, COUNT(*)::int AS count FROM printers GROUP BY type ORDER BY count DESC`);
    const byDept = await pool.query(`
      SELECT d.name AS department_name, COUNT(p.id)::int AS count
      FROM printers p LEFT JOIN departments d ON p.department_id = d.id
      GROUP BY d.name ORDER BY count DESC
    `);
    const quotaAlerts = await pool.query(`
      SELECT pq.*, d.name AS department_name 
      FROM print_quotas pq JOIN departments d ON pq.department_id = d.id
      WHERE pq.status = 'active' AND pq.current_usage >= (pq.monthly_limit * pq.alert_threshold / 100)
      ORDER BY (pq.current_usage::float / NULLIF(pq.monthly_limit, 0)) DESC
    `);
    const supRow = supplies.rows[0] || {};
    res.json({
      ...printers.rows[0],
      total_supplies: supRow.total || 0,
      low_supplies: supRow.low || 0,
      critical_supplies: supRow.critical || 0,
      empty_supplies: supRow.empty || 0,
      supplies: supRow,
      by_type: byType.rows,
      by_department: byDept.rows,
      quota_alerts: quotaAlerts.rows
    });
  } catch (err) {
    logger.error('Print stats error:', err);
    res.status(500).json({ error: 'حدث خطأ في جلب الإحصائيات' });
  }
};

// ─── Printers CRUD ──────────────────────────────────
exports.getAll = async (req, res) => {
  try {
    const { status, type, department_id, search } = req.query;
    let where = 'WHERE 1=1';
    const params = [];

    if (status) { params.push(status); where += ` AND p.status = $${params.length}`; }
    if (type) { params.push(type); where += ` AND p.type = $${params.length}`; }
    if (department_id) { params.push(department_id); where += ` AND p.department_id = $${params.length}`; }
    if (search) {
      params.push(`%${search}%`);
      where += ` AND (p.name ILIKE $${params.length} OR p.model ILIKE $${params.length} OR p.serial_number ILIKE $${params.length} OR p.ip_address ILIKE $${params.length})`;
    }

    const result = await pool.query(`
      SELECT p.*, d.name AS department_name,
        (SELECT COUNT(*)::int FROM printer_supplies ps WHERE ps.printer_id = p.id AND ps.status IN ('low','critical','empty')) AS supply_alerts,
        lj.completed_at AS last_activity_at,
        lj.username AS last_activity_user,
        lj.document_name AS last_activity_document,
        lj.job_id AS last_activity_job_id,
        lj.client_host AS last_activity_client_host
      FROM printers p
      LEFT JOIN departments d ON p.department_id = d.id
      LEFT JOIN LATERAL (
        SELECT j.completed_at, j.username, j.document_name, j.job_id, j.client_host
        FROM printer_print_jobs j
        WHERE j.printer_id = p.id
        ORDER BY j.completed_at DESC NULLS LAST, j.id DESC
        LIMIT 1
      ) lj ON true
      ${where}
      ORDER BY p.name
    `, params);
    res.json(result.rows);
  } catch (err) {
    logger.error('Get printers error:', err);
    res.status(500).json({ error: 'حدث خطأ في جلب الطابعات' });
  }
};

exports.getById = async (req, res) => {
  try {
    const { id } = req.params;
    const printer = await pool.query(`
      SELECT p.*, d.name AS department_name
      FROM printers p LEFT JOIN departments d ON p.department_id = d.id
      WHERE p.id = $1
    `, [id]);
    if (!printer.rows.length) return res.status(404).json({ error: 'الطابعة غير موجودة' });

    const supplies = await pool.query(`SELECT * FROM printer_supplies WHERE printer_id = $1 ORDER BY color`, [id]);
    const maintenance = await pool.query(`SELECT * FROM printer_maintenance_log WHERE printer_id = $1 ORDER BY performed_at DESC LIMIT 20`, [id]);

    res.json({ ...printer.rows[0], supplies: supplies.rows, maintenance_log: maintenance.rows });
  } catch (err) {
    logger.error('Get printer detail error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, model, brand, serial_number, ip_address, location, department_id, type, color_support, connection_type, status, purchase_date, warranty_end, monthly_duty_cycle, notes } = req.body;
    const result = await pool.query(`
      INSERT INTO printers (name, model, brand, serial_number, ip_address, location, department_id, type, color_support, connection_type, status, purchase_date, warranty_end, monthly_duty_cycle, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *
    `, [name, model, brand, serial_number, ip_address, location, department_id || null, type || 'laser', color_support || false, connection_type || 'network', status || 'active', purchase_date || null, warranty_end || null, monthly_duty_cycle || null, notes || null]);
    logActivity(req, ACTIONS.CREATE, 'printer', result.rows[0].id, name, `تم إضافة طابعة: ${name}`);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    logger.error('Create printer error:', err);
    res.status(500).json({ error: 'حدث خطأ في إضافة الطابعة' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, model, brand, serial_number, ip_address, location, department_id, type, color_support, connection_type, status, purchase_date, warranty_end, monthly_duty_cycle, total_pages_printed, notes } = req.body;
    const result = await pool.query(`
      UPDATE printers SET name=$1, model=$2, brand=$3, serial_number=$4, ip_address=$5, location=$6, department_id=$7, type=$8, color_support=$9, connection_type=$10, status=$11, purchase_date=$12, warranty_end=$13, monthly_duty_cycle=$14, total_pages_printed=$15, notes=$16, updated_at=NOW()
      WHERE id=$17 RETURNING *
    `, [name, model, brand, serial_number, ip_address, location, department_id || null, type, color_support, connection_type, status, purchase_date || null, warranty_end || null, monthly_duty_cycle || null, total_pages_printed || 0, notes || null, id]);
    if (!result.rows.length) return res.status(404).json({ error: 'الطابعة غير موجودة' });
    logActivity(req, ACTIONS.UPDATE, 'printer', id, name, `تم تعديل طابعة: ${name}`);
    res.json(result.rows[0]);
  } catch (err) {
    logger.error('Update printer error:', err);
    res.status(500).json({ error: 'حدث خطأ في تعديل الطابعة' });
  }
};

exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    const printer = await pool.query('SELECT name FROM printers WHERE id=$1', [id]);
    if (!printer.rows.length) return res.status(404).json({ error: 'الطابعة غير موجودة' });
    await pool.query('DELETE FROM printers WHERE id=$1', [id]);
    logActivity(req, ACTIONS.DELETE, 'printer', id, printer.rows[0].name, `تم حذف طابعة: ${printer.rows[0].name}`);
    res.json({ message: 'تم حذف الطابعة بنجاح' });
  } catch (err) {
    logger.error('Delete printer error:', err);
    res.status(500).json({ error: 'حدث خطأ في حذف الطابعة' });
  }
};

// ─── Supplies CRUD ──────────────────────────────────
exports.getSupplies = async (req, res) => {
  try {
    const { printer_id, status } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (printer_id) { params.push(printer_id); where += ` AND ps.printer_id = $${params.length}`; }
    if (status) { params.push(status); where += ` AND ps.status = $${params.length}`; }

    const result = await pool.query(`
      SELECT ps.*, p.name AS printer_name
      FROM printer_supplies ps JOIN printers p ON ps.printer_id = p.id
      ${where} ORDER BY ps.status DESC, p.name
    `, params);
    res.json(result.rows);
  } catch (err) {
    logger.error('Get supplies error:', err);
    res.status(500).json({ error: 'حدث خطأ في جلب المستلزمات' });
  }
};

exports.createSupply = async (req, res) => {
  try {
    const { printer_id, supply_type, color, model_number, current_level, status, installed_at, expected_yield, cost, notes } = req.body;
    const result = await pool.query(`
      INSERT INTO printer_supplies (printer_id, supply_type, color, model_number, current_level, status, installed_at, expected_yield, cost, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *
    `, [printer_id, supply_type || 'toner', color || 'black', model_number, current_level ?? 100, status || 'ok', installed_at || null, expected_yield || null, cost || null, notes || null]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    logger.error('Create supply error:', err);
    res.status(500).json({ error: 'حدث خطأ في إضافة المستلزم' });
  }
};

exports.updateSupply = async (req, res) => {
  try {
    const { id } = req.params;
    const { supply_type, color, model_number, current_level, status, installed_at, expected_yield, pages_printed_since, cost, notes } = req.body;
    const result = await pool.query(`
      UPDATE printer_supplies SET supply_type=$1, color=$2, model_number=$3, current_level=$4, status=$5, installed_at=$6, expected_yield=$7, pages_printed_since=$8, cost=$9, notes=$10, updated_at=NOW()
      WHERE id=$11 RETURNING *
    `, [supply_type, color, model_number, current_level, status, installed_at || null, expected_yield || null, pages_printed_since || 0, cost || null, notes || null, id]);
    if (!result.rows.length) return res.status(404).json({ error: 'المستلزم غير موجود' });
    res.json(result.rows[0]);
  } catch (err) {
    logger.error('Update supply error:', err);
    res.status(500).json({ error: 'حدث خطأ في تعديل المستلزم' });
  }
};

exports.deleteSupply = async (req, res) => {
  try {
    const { id } = req.params;
    const s = await pool.query('SELECT id FROM printer_supplies WHERE id=$1', [id]);
    if (!s.rows.length) return res.status(404).json({ error: 'المستلزم غير موجود' });
    await pool.query('DELETE FROM printer_supplies WHERE id=$1', [id]);
    res.json({ message: 'تم حذف المستلزم' });
  } catch (err) {
    logger.error('Delete supply error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// ─── Quotas CRUD ────────────────────────────────────
exports.getQuotas = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT pq.*, d.name AS department_name,
        CASE WHEN pq.monthly_limit > 0 THEN ROUND(pq.current_usage::numeric / pq.monthly_limit * 100) ELSE 0 END AS usage_percent,
        CASE WHEN pq.color_limit > 0 THEN ROUND(pq.color_usage::numeric / pq.color_limit * 100) ELSE 0 END AS color_usage_percent
      FROM print_quotas pq JOIN departments d ON pq.department_id = d.id
      ORDER BY d.name
    `);
    res.json(result.rows);
  } catch (err) {
    logger.error('Get quotas error:', err);
    res.status(500).json({ error: 'حدث خطأ في جلب الحصص' });
  }
};

exports.createQuota = async (req, res) => {
  try {
    const { department_id, monthly_limit, color_limit, alert_threshold } = req.body;
    const exists = await pool.query('SELECT id FROM print_quotas WHERE department_id=$1 AND status=\'active\'', [department_id]);
    if (exists.rows.length) return res.status(400).json({ error: 'يوجد حصة نشطة لهذا القسم بالفعل' });
    const result = await pool.query(`
      INSERT INTO print_quotas (department_id, monthly_limit, color_limit, alert_threshold, period_start, period_end)
      VALUES ($1, $2, $3, $4, date_trunc('month', CURRENT_DATE), (date_trunc('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day')::date)
      RETURNING *
    `, [department_id, monthly_limit || 1000, color_limit || 200, alert_threshold || 80]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    logger.error('Create quota error:', err);
    res.status(500).json({ error: 'حدث خطأ في إنشاء الحصة' });
  }
};

exports.updateQuota = async (req, res) => {
  try {
    const { id } = req.params;
    const { monthly_limit, color_limit, current_usage, color_usage, alert_threshold, status } = req.body;
    const result = await pool.query(`
      UPDATE print_quotas SET monthly_limit=$1, color_limit=$2, current_usage=$3, color_usage=$4, alert_threshold=$5, status=$6, updated_at=NOW()
      WHERE id=$7 RETURNING *
    `, [monthly_limit, color_limit, current_usage ?? 0, color_usage ?? 0, alert_threshold ?? 80, status || 'active', id]);
    if (!result.rows.length) return res.status(404).json({ error: 'الحصة غير موجودة' });
    res.json(result.rows[0]);
  } catch (err) {
    logger.error('Update quota error:', err);
    res.status(500).json({ error: 'حدث خطأ في تعديل الحصة' });
  }
};

exports.deleteQuota = async (req, res) => {
  try {
    const { id } = req.params;
    const q = await pool.query('SELECT id FROM print_quotas WHERE id=$1', [id]);
    if (!q.rows.length) return res.status(404).json({ error: 'الحصة غير موجودة' });
    await pool.query('DELETE FROM print_quotas WHERE id=$1', [id]);
    res.json({ message: 'تم حذف الحصة' });
  } catch (err) {
    logger.error('Delete quota error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// ─── Maintenance Log ────────────────────────────────
exports.addMaintenance = async (req, res) => {
  try {
    const { printer_id, maintenance_type, description, performed_by, cost, next_maintenance } = req.body;
    const result = await pool.query(`
      INSERT INTO printer_maintenance_log (printer_id, maintenance_type, description, performed_by, cost, next_maintenance)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING *
    `, [printer_id, maintenance_type, description, performed_by, cost || null, next_maintenance || null]);
    await pool.query(`UPDATE printers SET updated_at=NOW() WHERE id=$1`, [printer_id]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    logger.error('Add maintenance error:', err);
    res.status(500).json({ error: 'حدث خطأ في تسجيل الصيانة' });
  }
};

// ─── Network Monitoring (Phase 18) ──────────────────

exports.getLiveStatus = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        ls.*,
        p.name          AS printer_name,
        p.ip_address,
        p.type          AS printer_type,
        p.color_support,
        p.model,
        p.location,
        d.name          AS department_name,
        sc.enabled      AS snmp_enabled,
        sc.ipp_enabled,
        sc.community,
        sc.snmp_version,
        sc.last_error   AS snmp_last_error
      FROM printer_live_status ls
      JOIN printers p ON p.id = ls.printer_id
      LEFT JOIN departments d ON d.id = p.department_id
      LEFT JOIN printer_snmp_config sc ON sc.printer_id = ls.printer_id
      ORDER BY p.name
    `);
    res.json(rows);
  } catch (err) {
    logger.error('getLiveStatus error:', err);
    res.status(500).json({ error: 'حدث خطأ في جلب الحالة المباشرة' });
  }
};

exports.getLiveStatusById = async (req, res) => {
  try {
    const { id } = req.params;
    const ls = await pool.query(`
      SELECT ls.*, p.name AS printer_name, p.ip_address, p.model,
             sc.community, sc.snmp_version, sc.ipp_enabled, sc.ipp_port
      FROM printer_live_status ls
      JOIN printers p ON p.id = ls.printer_id
      LEFT JOIN printer_snmp_config sc ON sc.printer_id = ls.printer_id
      WHERE ls.printer_id = $1
    `, [id]);
    if (!ls.rows[0]) return res.status(404).json({ error: 'لم يتم العثور على حالة الطابعة' });

    const history = await pool.query(`
      SELECT recorded_at, status, reachable, toner_levels, page_count
      FROM printer_status_history
      WHERE printer_id = $1 ORDER BY recorded_at DESC LIMIT 96
    `, [id]);

    res.json({ ...ls.rows[0], history: history.rows });
  } catch (err) {
    logger.error('getLiveStatusById error:', err);
    res.status(500).json({ error: 'حدث خطأ في جلب التفاصيل' });
  }
};

exports.getPrintJobs = async (req, res) => {
  try {
    const { printer_id, username, from, to, page = 1, limit = 50 } = req.query;
    const params = [];
    let where = 'WHERE 1=1';

    if (printer_id) { params.push(printer_id); where += ` AND j.printer_id = $${params.length}`; }
    if (username)   { params.push(`%${username}%`); where += ` AND j.username ILIKE $${params.length}`; }
    if (from)       { params.push(from); where += ` AND j.completed_at >= $${params.length}`; }
    if (to)         { params.push(to);   where += ` AND j.completed_at <= $${params.length}`; }

    const offset = (parseInt(page) - 1) * parseInt(limit);
    params.push(parseInt(limit)); const limitIdx = params.length;
    params.push(offset);          const offsetIdx = params.length;

    const { rows } = await pool.query(`
      SELECT j.*, p.name AS printer_name, p.ip_address
      FROM printer_print_jobs j
      JOIN printers p ON p.id = j.printer_id
      ${where}
      ORDER BY j.completed_at DESC NULLS LAST
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `, params);

    const countParams = params.slice(0, params.length - 2);
    const { rows: cnt } = await pool.query(
      `SELECT COUNT(*)::int AS total FROM printer_print_jobs j ${where}`,
      countParams
    );

    res.json({ jobs: rows, total: cnt[0].total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    logger.error('getPrintJobs error:', err);
    res.status(500).json({ error: 'حدث خطأ في جلب مهام الطباعة' });
  }
};

exports.getPrintJobStats = async (req, res) => {
  try {
    const { printer_id, from, to } = req.query;
    const params = [];
    let where = 'WHERE 1=1';
    if (printer_id) { params.push(printer_id); where += ` AND printer_id = $${params.length}`; }
    if (from) { params.push(from); where += ` AND completed_at >= $${params.length}`; }
    if (to)   { params.push(to);   where += ` AND completed_at <= $${params.length}`; }

    const [topUsers, daily, colorBw] = await Promise.all([
      pool.query(`
        SELECT username,
               COUNT(*)::int AS jobs,
               COALESCE(SUM(pages),0)::int AS total_pages,
               COALESCE(SUM(color_pages),0)::int AS color_pages
        FROM printer_print_jobs ${where} AND username IS NOT NULL
        GROUP BY username ORDER BY total_pages DESC LIMIT 10
      `, params),
      pool.query(`
        SELECT DATE(completed_at) AS day,
               COUNT(*)::int AS jobs,
               COALESCE(SUM(pages),0)::int AS pages,
               COALESCE(SUM(color_pages),0)::int AS color_pages
        FROM printer_print_jobs ${where} AND completed_at IS NOT NULL
        GROUP BY DATE(completed_at) ORDER BY day DESC LIMIT 30
      `, params),
      pool.query(`
        SELECT COALESCE(SUM(color_pages),0)::int AS color_pages,
               COALESCE(SUM(bw_pages),0)::int AS bw_pages,
               COALESCE(SUM(pages),0)::int AS total_pages
        FROM printer_print_jobs ${where}
      `, params),
    ]);

    res.json({
      top_users: topUsers.rows,
      daily_trend: daily.rows,
      color_bw: colorBw.rows[0],
    });
  } catch (err) {
    logger.error('getPrintJobStats error:', err);
    res.status(500).json({ error: 'حدث خطأ في جلب الإحصائيات' });
  }
};

exports.saveSnmpConfig = async (req, res) => {
  try {
    const { id } = req.params;
    const { community = 'public', snmp_version: rawVer = 'v2c', port = 161, ipp_enabled = false, ipp_port = 631, enabled = true } = req.body;
    // Normalize: "2c" → "v2c", "1" → "v1"
    const snmp_version = rawVer.startsWith('v') ? rawVer : `v${rawVer}`;

    // Validate printer exists
    const { rows: p } = await pool.query(`SELECT id FROM printers WHERE id = $1`, [id]);
    if (!p[0]) return res.status(404).json({ error: 'الطابعة غير موجودة' });

    const { rows } = await pool.query(`
      INSERT INTO printer_snmp_config (printer_id, community, snmp_version, port, ipp_enabled, ipp_port, enabled)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (printer_id) DO UPDATE SET
        community    = EXCLUDED.community,
        snmp_version = EXCLUDED.snmp_version,
        port         = EXCLUDED.port,
        ipp_enabled  = EXCLUDED.ipp_enabled,
        ipp_port     = EXCLUDED.ipp_port,
        enabled      = EXCLUDED.enabled,
        updated_at   = NOW()
      RETURNING *
    `, [id, community, snmp_version, parseInt(port), ipp_enabled, parseInt(ipp_port), enabled]);

    await logActivity(req, ACTIONS.UPDATE, 'printer_snmp_config', id, { community, snmp_version, enabled });
    res.json(rows[0]);
  } catch (err) {
    logger.error('saveSnmpConfig error:', err);
    res.status(500).json({ error: 'حدث خطأ في حفظ إعدادات SNMP' });
  }
};

exports.testSnmpConnection = async (req, res) => {
  try {
    const { id } = req.params;
    // Body values take priority over saved DB values (allows testing before saving)
    const {
      community: bodyCommunity,
      snmp_version: bodyVersion,
      port: bodyPort,
      ipp_enabled: bodyIppEnabled,
      ipp_port: bodyIppPort,
    } = req.body || {};

    const { rows: p } = await pool.query(`
      SELECT p.ip_address, sc.community, sc.snmp_version, sc.port, sc.ipp_enabled, sc.ipp_port
      FROM printers p
      LEFT JOIN printer_snmp_config sc ON sc.printer_id = p.id
      WHERE p.id = $1
    `, [id]);
    if (!p[0]) return res.status(404).json({ error: 'الطابعة غير موجودة' });
    if (!p[0].ip_address) return res.status(400).json({ error: 'لا يوجد عنوان IP للطابعة — أضف IP للطابعة أولاً من تاب الطابعات' });

    const db = p[0];
    // Use form body values first, fall back to saved DB config, then defaults
    const community   = bodyCommunity  || db.community   || 'public';
    const snmpVersion = bodyVersion    || db.snmp_version || 'v2c';
    const snmpPort    = parseInt(bodyPort    || db.port    || 161);
    const ippEnabled  = bodyIppEnabled !== undefined ? bodyIppEnabled : (db.ipp_enabled ?? false);
    const ippPort     = parseInt(bodyIppPort || db.ipp_port || 631);
    const ip          = db.ip_address;

    const { testSnmpConnection: runSnmpTest, pollPrinter } = require('../utils/snmpClient');
    const { testIppConnection } = require('../utils/ippClient');

    const snmpResult = await runSnmpTest(ip, community, snmpVersion, snmpPort);

    let ippResult = null;
    if (ippEnabled) {
      ippResult = await testIppConnection(ip, ippPort);
    }

    let fullPoll = null;
    if (snmpResult.success) {
      fullPoll = await pollPrinter(ip, community, snmpVersion, snmpPort);
    }

    res.json({ snmp: snmpResult, ipp: ippResult, poll: fullPoll, tested_ip: ip });
  } catch (err) {
    logger.error('testSnmpConnection error:', err);
    res.status(500).json({ error: 'حدث خطأ في اختبار الاتصال' });
  }
};

// Same as testSnmpConnection but takes printer_id from body (used by LiveMonitoringTab)
exports.testSnmpConnectionByBody = async (req, res) => {
  req.params = { id: req.body.printer_id };
  return exports.testSnmpConnection(req, res);
};

// Same as saveSnmpConfig but takes printer_id from body
exports.saveSnmpConfigByBody = async (req, res) => {
  req.params = { id: req.body.printer_id };
  return exports.saveSnmpConfig(req, res);
};

// ─── Cost Settings (Phase 19.1) ─────────────────────

exports.getCostSettings = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT cs.*, p.name AS printer_name, p.model, p.color_support
      FROM printer_cost_settings cs
      JOIN printers p ON p.id = cs.printer_id
      ORDER BY p.name
    `);
    res.json(rows);
  } catch (err) {
    logger.error('getCostSettings error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.saveCostSettings = async (req, res) => {
  try {
    const { id } = req.params;
    const { bw_cost_per_page = 0.05, color_cost_per_page = 0.25, currency = 'EGP' } = req.body;
    const { rows } = await pool.query(`
      INSERT INTO printer_cost_settings (printer_id, bw_cost_per_page, color_cost_per_page, currency)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (printer_id) DO UPDATE SET
        bw_cost_per_page = EXCLUDED.bw_cost_per_page,
        color_cost_per_page = EXCLUDED.color_cost_per_page,
        currency = EXCLUDED.currency,
        updated_at = NOW()
      RETURNING *
    `, [id, bw_cost_per_page, color_cost_per_page, currency]);
    res.json(rows[0]);
  } catch (err) {
    logger.error('saveCostSettings error:', err);
    res.status(500).json({ error: 'حدث خطأ في حفظ إعدادات التكلفة' });
  }
};

exports.getCostByDept = async (req, res) => {
  try {
    const { from, to } = req.query;
    let dateFilter = '';
    const params = [];
    if (from) { params.push(from); dateFilter += ` AND j.completed_at >= $${params.length}`; }
    if (to) { params.push(to); dateFilter += ` AND j.completed_at <= $${params.length}`; }

    const { rows } = await pool.query(`
      SELECT 
        d.id AS department_id,
        d.name AS department_name,
        COALESCE(SUM(j.bw_pages), 0)::int AS bw_pages,
        COALESCE(SUM(j.color_pages), 0)::int AS color_pages,
        COALESCE(SUM(j.pages), 0)::int AS total_pages,
        COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05)), 0)::numeric(12,2) AS bw_cost,
        COALESCE(SUM(j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS color_cost,
        COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS total_cost,
        db.monthly_budget,
        db.spent AS budget_spent
      FROM departments d
      LEFT JOIN printers p ON p.department_id = d.id
      LEFT JOIN printer_print_jobs j ON j.printer_id = p.id ${dateFilter}
      LEFT JOIN printer_cost_settings cs ON cs.printer_id = p.id
      LEFT JOIN dept_print_budgets db ON db.department_id = d.id AND db.period_month = date_trunc('month', CURRENT_DATE)
      GROUP BY d.id, d.name, db.monthly_budget, db.spent
      HAVING COALESCE(SUM(j.pages), 0) > 0
      ORDER BY total_cost DESC
    `, params);
    res.json(rows);
  } catch (err) {
    logger.error('getCostByDept error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.getCostByUser = async (req, res) => {
  try {
    const { from, to } = req.query;
    let dateFilter = '';
    const params = [];
    if (from) { params.push(from); dateFilter += ` AND j.completed_at >= $${params.length}`; }
    if (to) { params.push(to); dateFilter += ` AND j.completed_at <= $${params.length}`; }

    const { rows } = await pool.query(`
      SELECT 
        j.username,
        COALESCE(SUM(j.bw_pages), 0)::int AS bw_pages,
        COALESCE(SUM(j.color_pages), 0)::int AS color_pages,
        COALESCE(SUM(j.pages), 0)::int AS total_pages,
        COUNT(*)::int AS total_jobs,
        COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS total_cost
      FROM printer_print_jobs j
      LEFT JOIN printer_cost_settings cs ON cs.printer_id = j.printer_id
      WHERE j.username IS NOT NULL ${dateFilter}
      GROUP BY j.username
      ORDER BY total_cost DESC
      LIMIT 30
    `, params);
    res.json(rows);
  } catch (err) {
    logger.error('getCostByUser error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.getDeptBudgets = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT db.*, d.name AS department_name,
        CASE WHEN db.monthly_budget > 0 THEN ROUND(db.spent / db.monthly_budget * 100)::int ELSE 0 END AS usage_percent
      FROM dept_print_budgets db
      JOIN departments d ON d.id = db.department_id
      WHERE db.period_month = date_trunc('month', CURRENT_DATE)
      ORDER BY d.name
    `);
    res.json(rows);
  } catch (err) {
    logger.error('getDeptBudgets error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.saveDeptBudget = async (req, res) => {
  try {
    const { department_id, monthly_budget, currency = 'EGP' } = req.body;
    const { rows } = await pool.query(`
      INSERT INTO dept_print_budgets (department_id, monthly_budget, currency, period_month)
      VALUES ($1, $2, $3, date_trunc('month', CURRENT_DATE))
      ON CONFLICT (department_id, period_month) DO UPDATE SET
        monthly_budget = EXCLUDED.monthly_budget,
        currency = EXCLUDED.currency,
        updated_at = NOW()
      RETURNING *
    `, [department_id, monthly_budget, currency]);
    res.json(rows[0]);
  } catch (err) {
    logger.error('saveDeptBudget error:', err);
    res.status(500).json({ error: 'حدث خطأ في حفظ الميزانية' });
  }
};

// ─── Executive Dashboard (Phase 19.5) ───────────────

exports.getExecutiveSummary = async (req, res) => {
  try {
    // Current month stats
    const [printerStats, jobStats, costStats, alertStats, prevMonth] = await Promise.all([
      pool.query(`
        SELECT 
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'active')::int AS active,
          COUNT(*) FILTER (WHERE status = 'maintenance')::int AS maintenance,
          COUNT(*) FILTER (WHERE status = 'retired')::int AS retired,
          COALESCE(SUM(total_pages_printed), 0)::bigint AS lifetime_pages
        FROM printers
      `),
      pool.query(`
        SELECT 
          COUNT(*)::int AS total_jobs,
          COALESCE(SUM(pages), 0)::int AS total_pages,
          COALESCE(SUM(color_pages), 0)::int AS color_pages,
          COALESCE(SUM(bw_pages), 0)::int AS bw_pages,
          COUNT(DISTINCT username)::int AS unique_users,
          COUNT(DISTINCT printer_id)::int AS active_printers
        FROM printer_print_jobs
        WHERE completed_at >= date_trunc('month', CURRENT_DATE)
      `),
      pool.query(`
        SELECT 
          COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS total_cost,
          COALESCE(AVG(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,4) AS avg_cost_per_job
        FROM printer_print_jobs j
        LEFT JOIN printer_cost_settings cs ON cs.printer_id = j.printer_id
        WHERE j.completed_at >= date_trunc('month', CURRENT_DATE)
      `),
      pool.query(`
        SELECT 
          COUNT(*) FILTER (WHERE type = 'error')::int AS errors,
          COUNT(*) FILTER (WHERE type = 'warning')::int AS warnings
        FROM notifications
        WHERE link = '/it-management/print-management'
          AND created_at >= date_trunc('month', CURRENT_DATE)
      `),
      pool.query(`
        SELECT 
          COALESCE(SUM(pages), 0)::int AS total_pages,
          COUNT(*)::int AS total_jobs,
          COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS total_cost
        FROM printer_print_jobs j
        LEFT JOIN printer_cost_settings cs ON cs.printer_id = j.printer_id
        WHERE j.completed_at >= (date_trunc('month', CURRENT_DATE) - INTERVAL '1 month')
          AND j.completed_at < date_trunc('month', CURRENT_DATE)
      `)
    ]);

    // Top cost departments
    const topDepts = await pool.query(`
      SELECT d.name AS department_name,
        COALESCE(SUM(j.pages), 0)::int AS total_pages,
        COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS total_cost
      FROM departments d
      JOIN printers p ON p.department_id = d.id
      JOIN printer_print_jobs j ON j.printer_id = p.id AND j.completed_at >= date_trunc('month', CURRENT_DATE)
      LEFT JOIN printer_cost_settings cs ON cs.printer_id = p.id
      GROUP BY d.id, d.name ORDER BY total_cost DESC LIMIT 5
    `);

    // Unused printers (no jobs this month)
    const unused = await pool.query(`
      SELECT p.name, p.model, p.location, d.name AS department_name
      FROM printers p
      LEFT JOIN departments d ON d.id = p.department_id
      WHERE p.status = 'active'
        AND p.id NOT IN (
          SELECT DISTINCT printer_id FROM printer_print_jobs
          WHERE completed_at >= date_trunc('month', CURRENT_DATE)
        )
      ORDER BY p.name LIMIT 10
    `);

    // Supply alerts
    const supplyAlerts = await pool.query(`
      SELECT ls.toner_levels, p.name AS printer_name, p.id AS printer_id
      FROM printer_live_status ls
      JOIN printers p ON p.id = ls.printer_id
      WHERE ls.reachable = true
      ORDER BY p.name
    `);
    const lowSupplies = [];
    for (const row of supplyAlerts.rows) {
      const toners = typeof row.toner_levels === 'string' ? JSON.parse(row.toner_levels) : (row.toner_levels || []);
      for (const t of toners) {
        if (t.level_pct != null && t.level_pct <= 20) {
          lowSupplies.push({ printer_name: row.printer_name, printer_id: row.printer_id, color: t.color, level: t.level_pct, type: t.type });
        }
      }
    }

    const prev = prevMonth.rows[0];
    const cur = jobStats.rows[0];
    const curCost = costStats.rows[0];

    res.json({
      printers: printerStats.rows[0],
      this_month: { ...cur, ...curCost },
      prev_month: prev,
      change: {
        pages_pct: prev.total_pages > 0 ? Math.round((cur.total_pages - prev.total_pages) / prev.total_pages * 100) : null,
        cost_pct: parseFloat(prev.total_cost) > 0 ? Math.round((parseFloat(curCost.total_cost) - parseFloat(prev.total_cost)) / parseFloat(prev.total_cost) * 100) : null,
        jobs_pct: prev.total_jobs > 0 ? Math.round((cur.total_jobs - prev.total_jobs) / prev.total_jobs * 100) : null,
      },
      alerts: alertStats.rows[0],
      top_departments: topDepts.rows,
      unused_printers: unused.rows,
      low_supplies: lowSupplies,
    });
  } catch (err) {
    logger.error('getExecutiveSummary error:', err);
    res.status(500).json({ error: 'حدث خطأ في جلب الملخص التنفيذي' });
  }
};

// ═══════════════════════════════════════════════════════════
// ░  Phase 19.3 — Smart Maintenance Scheduling            ░
// ═══════════════════════════════════════════════════════════

exports.getMaintenanceSchedules = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT ms.*, p.name AS printer_name, p.model AS printer_model,
             v.name AS vendor_name
      FROM printer_maintenance_schedule ms
      JOIN printers p ON p.id = ms.printer_id
      LEFT JOIN vendors v ON v.id = ms.vendor_id
      ORDER BY ms.next_due ASC NULLS LAST
    `);
    res.json(rows);
  } catch (err) {
    logger.error('getMaintenanceSchedules error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.saveMaintenanceSchedule = async (req, res) => {
  try {
    const { id, printer_id, maintenance_type, interval_days, interval_pages, vendor_id, notes, is_active } = req.body;
    if (!printer_id || !maintenance_type) return res.status(400).json({ error: 'بيانات ناقصة' });

    if (id) {
      await pool.query(`
        UPDATE printer_maintenance_schedule
        SET maintenance_type=$1, interval_days=$2, interval_pages=$3, vendor_id=$4, notes=$5, is_active=$6, updated_at=NOW()
        WHERE id=$7
      `, [maintenance_type, interval_days || null, interval_pages || null, vendor_id || null, notes || null, is_active !== false, id]);
      res.json({ success: true });
    } else {
      const nextDue = interval_days ? new Date(Date.now() + interval_days * 86400000).toISOString() : null;
      const { rows } = await pool.query(`
        INSERT INTO printer_maintenance_schedule (printer_id, maintenance_type, interval_days, interval_pages, vendor_id, notes, is_active, next_due)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
      `, [printer_id, maintenance_type, interval_days || null, interval_pages || null, vendor_id || null, notes || null, is_active !== false, nextDue]);
      res.json(rows[0]);
    }
    await logActivity(req.user?.id, ACTIONS.UPDATE, 'printer_maintenance_schedule', id || null, { maintenance_type, printer_id });
  } catch (err) {
    logger.error('saveMaintenanceSchedule error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.deleteMaintenanceSchedule = async (req, res) => {
  try {
    await pool.query('DELETE FROM printer_maintenance_schedule WHERE id=$1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    logger.error('deleteMaintenanceSchedule error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.getDueMaintenances = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT ms.*, p.name AS printer_name, p.model AS printer_model,
             v.name AS vendor_name, v.phone AS vendor_phone,
             CASE WHEN ms.next_due < NOW() THEN 'overdue'
                  WHEN ms.next_due < NOW() + INTERVAL '7 days' THEN 'upcoming'
                  ELSE 'scheduled' END AS urgency
      FROM printer_maintenance_schedule ms
      JOIN printers p ON p.id = ms.printer_id
      LEFT JOIN vendors v ON v.id = ms.vendor_id
      WHERE ms.is_active = true
        AND ms.next_due IS NOT NULL
        AND ms.next_due <= NOW() + INTERVAL '30 days'
      ORDER BY ms.next_due ASC
    `);
    res.json(rows);
  } catch (err) {
    logger.error('getDueMaintenances error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.completeMaintenanceSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const schedule = await pool.query('SELECT * FROM printer_maintenance_schedule WHERE id=$1', [id]);
    if (!schedule.rows[0]) return res.status(404).json({ error: 'غير موجود' });

    const s = schedule.rows[0];
    const nextDue = s.interval_days ? new Date(Date.now() + s.interval_days * 86400000).toISOString() : null;

    // Update schedule
    await pool.query(`
      UPDATE printer_maintenance_schedule SET last_performed=NOW(), next_due=$1, updated_at=NOW() WHERE id=$2
    `, [nextDue, id]);

    // Log to maintenance_log
    await pool.query(`
      INSERT INTO printer_maintenance_log (printer_id, maintenance_type, description, performed_at, performed_by, cost, vendor_id)
      VALUES ($1,$2,$3,NOW(),$4,$5,$6)
    `, [s.printer_id, s.maintenance_type, `صيانة مجدولة: ${s.notes || s.maintenance_type}`, req.user?.name || 'System', req.body.cost || 0, s.vendor_id]);

    res.json({ success: true, next_due: nextDue });
  } catch (err) {
    logger.error('completeMaintenanceSchedule error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// ═══════════════════════════════════════════════════════════
// ░  Phase 19.6 — Print Policy Engine                      ░
// ═══════════════════════════════════════════════════════════

exports.getPrintPolicies = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT pp.*, d.name AS department_name
      FROM print_policies pp
      LEFT JOIN departments d ON d.id = pp.department_id
      ORDER BY pp.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    logger.error('getPrintPolicies error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.savePrintPolicy = async (req, res) => {
  try {
    const { id, name, department_id, user_pattern, color_allowed, duplex_required, daily_page_limit, monthly_page_limit, allowed_hours_start, allowed_hours_end, is_active } = req.body;
    if (!name) return res.status(400).json({ error: 'اسم السياسة مطلوب' });

    if (id) {
      await pool.query(`
        UPDATE print_policies SET name=$1, department_id=$2, user_pattern=$3, color_allowed=$4, duplex_required=$5,
          daily_page_limit=$6, monthly_page_limit=$7, allowed_hours_start=$8, allowed_hours_end=$9, is_active=$10, updated_at=NOW()
        WHERE id=$11
      `, [name, department_id || null, user_pattern || null, color_allowed !== false, duplex_required === true, daily_page_limit || null, monthly_page_limit || null, allowed_hours_start || null, allowed_hours_end || null, is_active !== false, id]);
      res.json({ success: true });
    } else {
      const { rows } = await pool.query(`
        INSERT INTO print_policies (name, department_id, user_pattern, color_allowed, duplex_required, daily_page_limit, monthly_page_limit, allowed_hours_start, allowed_hours_end, is_active)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *
      `, [name, department_id || null, user_pattern || null, color_allowed !== false, duplex_required === true, daily_page_limit || null, monthly_page_limit || null, allowed_hours_start || null, allowed_hours_end || null, is_active !== false]);
      res.json(rows[0]);
    }
    await logActivity(req.user?.id, ACTIONS.UPDATE, 'print_policies', id || null, { name });
  } catch (err) {
    logger.error('savePrintPolicy error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.deletePrintPolicy = async (req, res) => {
  try {
    await pool.query('DELETE FROM print_policies WHERE id=$1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    logger.error('deletePrintPolicy error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.getPolicyViolations = async (req, res) => {
  try {
    const { from, to } = req.query;
    let dateFilter = '';
    const params = [];
    if (from) { params.push(from); dateFilter += ` AND j.completed_at >= $${params.length}`; }
    if (to) { params.push(to); dateFilter += ` AND j.completed_at <= $${params.length}`; }

    // Get active policies
    const { rows: policies } = await pool.query(`SELECT * FROM print_policies WHERE is_active = true`);

    const violations = [];
    for (const policy of policies) {
      // Check daily limit violations
      if (policy.daily_page_limit) {
        const deptFilter = policy.department_id ? `AND p.department_id = ${parseInt(policy.department_id)}` : '';
        const userFilter = policy.user_pattern ? `AND j.username ILIKE '%' || $${params.length + 1} || '%'` : '';
        const qParams = [...params];
        if (policy.user_pattern) qParams.push(policy.user_pattern);

        const { rows } = await pool.query(`
          SELECT j.username, j.completed_at::date AS day, SUM(j.pages)::int AS daily_pages
          FROM printer_print_jobs j
          LEFT JOIN printers p ON p.id = j.printer_id
          WHERE j.username IS NOT NULL ${dateFilter} ${deptFilter} ${userFilter}
          GROUP BY j.username, j.completed_at::date
          HAVING SUM(j.pages) > ${parseInt(policy.daily_page_limit)}
          ORDER BY day DESC LIMIT 50
        `, qParams);

        rows.forEach(r => violations.push({
          policy_name: policy.name,
          type: 'daily_limit',
          username: r.username,
          day: r.day,
          value: r.daily_pages,
          limit: policy.daily_page_limit,
        }));
      }

      // Check color violations
      if (!policy.color_allowed) {
        const deptFilter = policy.department_id ? `AND p.department_id = ${parseInt(policy.department_id)}` : '';
        const { rows } = await pool.query(`
          SELECT j.username, COUNT(*)::int AS color_jobs, SUM(j.color_pages)::int AS color_pages
          FROM printer_print_jobs j
          LEFT JOIN printers p ON p.id = j.printer_id
          WHERE j.color_pages > 0 ${dateFilter} ${deptFilter}
          GROUP BY j.username ORDER BY color_pages DESC LIMIT 50
        `, params);

        rows.forEach(r => violations.push({
          policy_name: policy.name,
          type: 'color_forbidden',
          username: r.username,
          value: r.color_pages,
          limit: 0,
        }));
      }
    }

    res.json(violations);
  } catch (err) {
    logger.error('getPolicyViolations error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// ═══════════════════════════════════════════════════════════
// ░  Phase 19.4 — Printer Incidents (tickets)              ░
// ═══════════════════════════════════════════════════════════

exports.getPrinterTickets = async (req, res) => {
  try {
    const { printer_id } = req.query;
    let where = `t.category = 'printer'`;
    const params = [];
    if (printer_id) { params.push(printer_id); where += ` AND t.device_id = $${params.length}`; }

    const { rows } = await pool.query(`
      SELECT t.id, t.ticket_number, t.title, t.status, t.priority, t.created_at, t.device_id,
             p.name AS printer_name
      FROM tickets t
      LEFT JOIN printers p ON p.id = t.device_id
      WHERE ${where}
      ORDER BY t.created_at DESC LIMIT 100
    `, params);
    res.json(rows);
  } catch (err) {
    logger.error('getPrinterTickets error:', err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};


// Force SNMP poll immediately
exports.forcePoll = async (req, res) => {
  try {
    const { pollAllPrinters } = require('../services/printerPollingService');
    // Run async, don't wait for full completion
    pollAllPrinters().catch(err => logger.warn('[forcePoll] Background poll error:', err.message));
    res.json({ success: true, message: 'بدأ الفحص الفوري — ستُحدَّث البيانات خلال ثوانٍ' });
  } catch (err) {
    logger.error('forcePoll error:', err);
    res.status(500).json({ error: 'فشل تشغيل الفحص الفوري' });
  }
};
