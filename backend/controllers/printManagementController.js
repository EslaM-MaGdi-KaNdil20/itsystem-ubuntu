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
        COUNT(*) FILTER (WHERE status = 'maintenance')::int AS in_maintenance,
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
    const byType = await pool.query(`SELECT type, COUNT(*)::int AS count FROM printers GROUP BY type ORDER BY count DESC`);
    const byDept = await pool.query(`
      SELECT d.name AS department, COUNT(p.id)::int AS count 
      FROM printers p LEFT JOIN departments d ON p.department_id = d.id 
      GROUP BY d.name ORDER BY count DESC
    `);
    const quotaAlerts = await pool.query(`
      SELECT pq.*, d.name AS department_name 
      FROM print_quotas pq JOIN departments d ON pq.department_id = d.id
      WHERE pq.status = 'active' AND pq.current_usage >= (pq.monthly_limit * pq.alert_threshold / 100)
      ORDER BY (pq.current_usage::float / NULLIF(pq.monthly_limit, 0)) DESC
    `);
    res.json({
      ...printers.rows[0],
      supplies: supplies.rows[0],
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
        (SELECT COUNT(*)::int FROM printer_supplies ps WHERE ps.printer_id = p.id AND ps.status IN ('low','critical','empty')) AS supply_alerts
      FROM printers p
      LEFT JOIN departments d ON p.department_id = d.id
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
