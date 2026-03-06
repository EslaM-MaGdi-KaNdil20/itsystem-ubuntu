const pool = require('../config/database');
const { logActivity, ACTIONS } = require('./activityLogController');
const { paginate, paginatedResponse } = require('../utils/paginate');
const logger = require('../utils/logger');

// ══════════════════════════════════════════════════════════════════════════════
// GET ALL
// ══════════════════════════════════════════════════════════════════════════════
exports.getAll = async (req, res) => {
  try {
    const { category, status, search } = req.query;
    let where = 'WHERE 1=1';
    const params = [];

    if (category) { params.push(category); where += ` AND v.category = $${params.length}`; }
    if (status)   { params.push(status);   where += ` AND v.status = $${params.length}`; }
    if (search)   {
      params.push(`%${search}%`);
      where += ` AND (v.name ILIKE $${params.length} OR v.contact_person ILIKE $${params.length} OR v.email ILIKE $${params.length})`;
    }

    const pag = paginate(req.query);
    if (pag) {
      const countResult = await pool.query(`SELECT COUNT(*) FROM vendors v ${where}`, params);
      const result = await pool.query(`
        SELECT v.* FROM vendors v ${where}
        ORDER BY v.name
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `, [...params, pag.limit, pag.offset]);
      return res.json(paginatedResponse(result.rows, parseInt(countResult.rows[0].count), pag.page, pag.pageSize));
    }

    const result = await pool.query(`SELECT v.* FROM vendors v ${where} ORDER BY v.name`, params);
    res.json(result.rows);
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: 'حدث خطأ في جلب الموردين' });
  }
};

// ══════════════════════════════════════════════════════════════════════════════
// GET BY ID
// ══════════════════════════════════════════════════════════════════════════════
exports.getById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM vendors WHERE id = $1', [id]);
    if (!result.rows.length) return res.status(404).json({ error: 'المورد غير موجود' });
    res.json(result.rows[0]);
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// ══════════════════════════════════════════════════════════════════════════════
// CREATE
// ══════════════════════════════════════════════════════════════════════════════
exports.create = async (req, res) => {
  try {
    const {
      name, contact_person, email, phone, address, website,
      category, contract_start, contract_end, contract_value,
      payment_terms, status, notes
    } = req.body;

    const result = await pool.query(`
      INSERT INTO vendors
        (name, contact_person, email, phone, address, website,
         category, contract_start, contract_end, contract_value,
         payment_terms, status, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      RETURNING *
    `, [name, contact_person || null, email || null, phone || null,
        address || null, website || null, category || 'other',
        contract_start || null, contract_end || null, contract_value || null,
        payment_terms || null, status || 'active', notes || null]);

    logActivity(req, ACTIONS.CREATE, 'vendor', result.rows[0].id, name,
      `تم إضافة مورد: ${name}`);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: 'حدث خطأ في إنشاء المورد' });
  }
};

// ══════════════════════════════════════════════════════════════════════════════
// UPDATE
// ══════════════════════════════════════════════════════════════════════════════
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name, contact_person, email, phone, address, website,
      category, contract_start, contract_end, contract_value,
      payment_terms, status, notes
    } = req.body;

    const result = await pool.query(`
      UPDATE vendors SET
        name=$1, contact_person=$2, email=$3, phone=$4, address=$5, website=$6,
        category=$7, contract_start=$8, contract_end=$9, contract_value=$10,
        payment_terms=$11, status=$12, notes=$13, updated_at=NOW()
      WHERE id=$14 RETURNING *
    `, [name, contact_person || null, email || null, phone || null,
        address || null, website || null, category || 'other',
        contract_start || null, contract_end || null, contract_value || null,
        payment_terms || null, status || 'active', notes || null, id]);

    if (!result.rows.length) return res.status(404).json({ error: 'المورد غير موجود' });
    logActivity(req, ACTIONS.UPDATE, 'vendor', id, name, `تم تعديل مورد: ${name}`);
    res.json(result.rows[0]);
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: 'حدث خطأ في التعديل' });
  }
};

// ══════════════════════════════════════════════════════════════════════════════
// DELETE
// ══════════════════════════════════════════════════════════════════════════════
exports.deleteVendor = async (req, res) => {
  try {
    const { id } = req.params;
    const vendor = await pool.query('SELECT name FROM vendors WHERE id=$1', [id]);
    if (!vendor.rows.length) return res.status(404).json({ error: 'المورد غير موجود' });
    await pool.query('DELETE FROM vendors WHERE id=$1', [id]);
    logActivity(req, ACTIONS.DELETE, 'vendor', id, vendor.rows[0].name,
      `تم حذف مورد: ${vendor.rows[0].name}`);
    res.json({ message: 'تم الحذف' });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: 'حدث خطأ في الحذف' });
  }
};

// ══════════════════════════════════════════════════════════════════════════════
// STATS
// ══════════════════════════════════════════════════════════════════════════════
exports.getStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)::int AS total_vendors,
        COUNT(*) FILTER (WHERE status = 'active')::int   AS active,
        COUNT(*) FILTER (WHERE status = 'inactive')::int AS inactive,
        COUNT(*) FILTER (WHERE status = 'suspended')::int AS suspended,
        COUNT(*) FILTER (WHERE contract_end IS NOT NULL AND contract_end <= CURRENT_DATE + INTERVAL '60 days' AND contract_end > CURRENT_DATE)::int AS expiring_soon,
        COUNT(*) FILTER (WHERE contract_end IS NOT NULL AND contract_end < CURRENT_DATE)::int AS expired_contracts,
        COALESCE(SUM(contract_value), 0)::numeric AS total_contract_value
      FROM vendors
    `);
    const byCategory = await pool.query(`
      SELECT category, COUNT(*)::int AS count
      FROM vendors GROUP BY category ORDER BY count DESC
    `);
    res.json({ ...result.rows[0], by_category: byCategory.rows });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: 'حدث خطأ في الإحصائيات' });
  }
};
