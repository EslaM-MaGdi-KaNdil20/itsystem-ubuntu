const pool = require('../config/database');
const logger = require('../utils/logger');

// ── Auto-generate checklist items from DB ──────────────────────────
async function generateItems(employeeId) {
  const items = [];

  // 1. Devices currently assigned
  const devices = await pool.query(`
    SELECT da.id as assignment_id, da.device_id,
           d.asset_tag, d.brand, d.model,
           dt.name_ar as type_ar, dt.name as type_en
    FROM device_assignments da
    JOIN devices d ON da.device_id = d.id
    LEFT JOIN device_types dt ON d.device_type_id = dt.id
    WHERE da.employee_id = $1 AND da.is_current = true
  `, [employeeId]);

  for (const dev of devices.rows) {
    items.push({
      category: 'device',
      item_type: 'device_return',
      ref_id: dev.device_id,
      title: `تسليم ${dev.type_ar || dev.type_en || 'جهاز'}: ${dev.brand || ''} ${dev.model || ''}`.trim(),
      description: `Asset Tag: ${dev.asset_tag || '-'} | Serial: ${dev.serial_number || '-'}`
    });
  }

  // 2. Email accounts
  const emails = await pool.query(`
    SELECT id, email_address, source, status
    FROM email_accounts
    WHERE employee_id = $1 AND status != 'inactive'
  `, [employeeId]);

  for (const em of emails.rows) {
    items.push({
      category: 'email',
      item_type: 'email_deactivate',
      ref_id: em.id,
      title: `تعطيل البريد الإلكتروني: ${em.email_address}`,
      description: em.source === 'cpanel' ? 'حساب cPanel — يتطلب تعطيل من لوحة الاستضافة' : 'بريد خارجي — يتطلب إلغاء التفعيل يدوياً'
    });
  }

  // 3. Standard manual checklist items
  const standard = [
    { category: 'ad',       item_type: 'ad_account_disable',    title: 'تعطيل حساب Active Directory',      description: 'تعطيل حساب المستخدم في الـ AD ومنع الدخول للشبكة' },
    { category: 'ad',       item_type: 'ad_group_remove',        title: 'إزالة من مجموعات الـ AD',          description: 'إزالة المستخدم من جميع Groups والـ Distribution Lists' },
    { category: 'password', item_type: 'password_review',        title: 'مراجعة كلمات المرور المشتركة',     description: 'مراجعة password vault وتغيير أي كلمات مرور مشتركة مع الموظف' },
    { category: 'other',    item_type: 'vpn_revoke',             title: 'إلغاء صلاحيات VPN',               description: 'حذف أو تعطيل الـ VPN profile الخاص بالموظف' },
    { category: 'other',    item_type: 'access_card',            title: 'استرداد بطاقة الدخول',            description: 'استرداد بطاقة الـ Access Card وإلغاء تفعيلها' },
    { category: 'other',    item_type: 'handover_doc',           title: 'تسليم ملف التسليم والاستلام',      description: 'التأكد من إتمام عملية نقل المهام للشخص البديل' },
    { category: 'other',    item_type: 'subscription_review',    title: 'مراجعة الاشتراكات البرمجية',      description: 'نقل أو إلغاء أي اشتراكات مرتبطة بالموظف' },
  ];

  for (const s of standard) {
    items.push({ ...s, ref_id: null });
  }

  return items;
}

// ── GET all checklists ────────────────────────────────────────────
exports.getAll = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT oc.*,
        COUNT(oi.id) FILTER (WHERE oi.status = 'pending') as pending_count,
        COUNT(oi.id) FILTER (WHERE oi.status = 'done') as done_count,
        COUNT(oi.id) as total_count
      FROM offboarding_checklists oc
      LEFT JOIN offboarding_items oi ON oi.checklist_id = oc.id
      GROUP BY oc.id
      ORDER BY oc.created_at DESC
      LIMIT 100
    `);
    res.json(result.rows);
  } catch (e) {
    logger.error('offboarding getAll:', e);
    res.status(500).json({ error: e.message });
  }
};

// ── GET or CREATE checklist for employee ─────────────────────────
exports.getOrCreate = async (req, res) => {
  const { employeeId } = req.params;
  try {
    // Check for existing in_progress checklist
    const existing = await pool.query(`
      SELECT oc.*,
        json_agg(oi.* ORDER BY oi.category, oi.id) FILTER (WHERE oi.id IS NOT NULL) as items
      FROM offboarding_checklists oc
      LEFT JOIN offboarding_items oi ON oi.checklist_id = oc.id
      WHERE oc.employee_id = $1 AND oc.status = 'in_progress'
      GROUP BY oc.id
      ORDER BY oc.created_at DESC
      LIMIT 1
    `, [employeeId]);

    if (existing.rows.length > 0) {
      return res.json(existing.rows[0]);
    }

    // Get employee info
    const emp = await pool.query(`
      SELECT e.*, d.name as department_name
      FROM employees e LEFT JOIN departments d ON d.id = e.department_id
      WHERE e.id = $1
    `, [employeeId]);

    if (emp.rows.length === 0) return res.status(404).json({ error: 'الموظف غير موجود' });
    const e = emp.rows[0];

    // Get initiator name
    const initiator = req.user;

    // Create checklist + items in a transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      const checklist = await client.query(`
        INSERT INTO offboarding_checklists (employee_id, employee_name, department_name, job_title, initiated_by, initiated_by_name)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `, [employeeId, e.full_name, e.department_name, e.job_title, initiator?.id, initiator?.full_name || initiator?.email]);

      const checklistId = checklist.rows[0].id;

      // Generate items
      const items = await generateItems(employeeId);
      const insertedItems = [];
      for (const item of items) {
        const ins = await client.query(`
          INSERT INTO offboarding_items(checklist_id, category, item_type, ref_id, title, description)
          VALUES ($1,$2,$3,$4,$5,$6) RETURNING *
        `, [checklistId, item.category, item.item_type, item.ref_id, item.title, item.description || null]);
        insertedItems.push(ins.rows[0]);
      }

      await client.query('COMMIT');
      res.json({ ...checklist.rows[0], items: insertedItems });
    } catch (txError) {
      await client.query('ROLLBACK');
      throw txError;
    } finally {
      client.release();
    }
  } catch (e) {
    logger.error('offboarding getOrCreate:', e);
    res.status(500).json({ error: e.message });
  }
};

// ── GET single checklist ─────────────────────────────────────────
exports.getOne = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT oc.*,
        json_agg(oi.* ORDER BY oi.category, oi.id) FILTER (WHERE oi.id IS NOT NULL) as items
      FROM offboarding_checklists oc
      LEFT JOIN offboarding_items oi ON oi.checklist_id = oc.id
      WHERE oc.id = $1
      GROUP BY oc.id
    `, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'غير موجود' });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// ── UPDATE item status ───────────────────────────────────────────
exports.updateItem = async (req, res) => {
  const { checklistId, itemId } = req.params;
  const { status, notes } = req.body; // status: pending | done | skipped | na
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    const result = await client.query(`
      UPDATE offboarding_items
      SET status = $1,
          notes = COALESCE($2, notes),
          completed_by = $3,
          completed_by_name = $4,
          completed_at = CASE WHEN $1 = 'done' THEN NOW() ELSE NULL END
      WHERE id = $5 AND checklist_id = $6
      RETURNING *
    `, [status, notes, req.user?.id, req.user?.full_name || req.user?.email, itemId, checklistId]);

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'العنصر غير موجود' });
    }

    // Auto-complete checklist if all items done/skipped/na
    const remaining = await client.query(`
      SELECT COUNT(*) FROM offboarding_items
      WHERE checklist_id = $1 AND status = 'pending'
    `, [checklistId]);

    if (parseInt(remaining.rows[0].count) === 0) {
      await client.query(`UPDATE offboarding_checklists SET status='completed', completed_at=NOW() WHERE id=$1`, [checklistId]);
    }

    await client.query('COMMIT');
    res.json(result.rows[0]);
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
};

// ── Complete checklist manually ──────────────────────────────────
exports.complete = async (req, res) => {
  const { id } = req.params;
  const { notes } = req.body;
  try {
    const result = await pool.query(`
      UPDATE offboarding_checklists
      SET status='completed', completed_at=NOW(), notes=COALESCE($2, notes)
      WHERE id=$1 RETURNING *
    `, [id, notes]);
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// ── Add custom item ──────────────────────────────────────────────
exports.addItem = async (req, res) => {
  const { checklistId } = req.params;
  const { title, description, category } = req.body;
  try {
    const result = await pool.query(`
      INSERT INTO offboarding_items(checklist_id, category, item_type, title, description)
      VALUES ($1, $2, 'custom', $3, $4) RETURNING *
    `, [checklistId, category || 'other', title, description]);
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// ── Delete checklist ─────────────────────────────────────────────
exports.deleteChecklist = async (req, res) => {
  try {
    await pool.query('DELETE FROM offboarding_checklists WHERE id=$1', [req.params.id]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
