const pool = require('../config/database');
const { logActivity, ACTIONS, ENTITIES } = require('./activityLogController');
const { encrypt, decrypt } = require('../utils/encryption');
const { triggerN8n } = require('../utils/n8nService');
const { paginate, paginatedResponse } = require('../utils/paginate');
const logger = require('../utils/logger');

// Get device types
// ── Public device info (no auth) ─────────────────────────────────────────────
exports.getPublicInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT d.id, d.brand, d.model, d.asset_tag, d.serial_number,
             d.status, d.purchase_date, d.warranty_end, d.location, d.notes,
             dt.name_ar AS device_type_ar, dt.icon
      FROM devices d
      JOIN device_types dt ON d.device_type_id = dt.id
      WHERE d.id = $1 AND d.is_active = true
    `, [id]);

    if (!result.rows.length) return res.status(404).json({ error: 'الجهاز غير موجود' });

    const assignment = await pool.query(`
      SELECT da.assigned_date, da.windows_username,
             e.full_name AS employee_name, e.job_title,
             dep.name AS department_name
      FROM device_assignments da
      JOIN employees e ON da.employee_id = e.id
      LEFT JOIN departments dep ON e.department_id = dep.id
      WHERE da.device_id = $1 AND da.is_current = true
    `, [id]);

    const licenses = await pool.query(`
      SELECT l.name, l.vendor, l.type, l.key_type,
             la.license_key, la.assigned_date
      FROM license_assignments la
      JOIN licenses l ON la.license_id = l.id
      WHERE la.device_id = $1 AND la.is_current = true
      ORDER BY l.type, l.name
    `, [id]);

    const maintenance = await pool.query(`
      SELECT maintenance_type AS type, description, status, start_date, end_date
      FROM maintenance_records
      WHERE device_id = $1
      ORDER BY start_date DESC
      LIMIT 5
    `, [id]);

    res.json({
      ...result.rows[0],
      current_assignment: assignment.rows[0] || null,
      licenses: licenses.rows,
      recent_maintenance: maintenance.rows
    });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

exports.getDeviceTypes = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM device_types ORDER BY id ASC');
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching device types:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب أنواع الأجهزة' });
  }
};

exports.createDeviceType = async (req, res) => {
  try {
    const { name, name_ar, icon = 'other' } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'اسم النوع مطلوب' });

    const result = await pool.query(
      `INSERT INTO device_types (name, name_ar, icon)
       VALUES ($1, $2, $3)
       ON CONFLICT (name) DO NOTHING
       RETURNING *`,
      [name.trim(), (name_ar || name).trim(), icon]
    );

    if (!result.rows.length) return res.status(409).json({ error: 'هذا النوع موجود بالفعل' });

    await logActivity(req.user?.id, ACTIONS.CREATE, ENTITIES.DEVICE, null, { type: name });
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    logger.error('Error creating device type:', error);
    res.status(500).json({ error: 'حدث خطأ في إضافة نوع الجهاز' });
  }
};

exports.updateDeviceType = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, name_ar, icon } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'اسم النوع مطلوب' });

    const result = await pool.query(
      `UPDATE device_types SET name = $1, name_ar = $2, icon = COALESCE($3, icon)
       WHERE id = $4 RETURNING *`,
      [name.trim(), (name_ar || name).trim(), icon || null, id]
    );

    if (!result.rows.length) return res.status(404).json({ error: 'النوع غير موجود' });
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    logger.error('Error updating device type:', error);
    res.status(500).json({ error: 'حدث خطأ في تحديث نوع الجهاز' });
  }
};

exports.deleteDeviceType = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if any devices use this type
    const check = await pool.query('SELECT COUNT(*) FROM devices WHERE device_type_id = $1', [id]);
    if (parseInt(check.rows[0].count) > 0) {
      return res.status(400).json({ error: `لا يمكن حذف هذا النوع — يوجد ${check.rows[0].count} جهاز مرتبط به` });
    }

    const result = await pool.query('DELETE FROM device_types WHERE id = $1 RETURNING *', [id]);
    if (!result.rows.length) return res.status(404).json({ error: 'النوع غير موجود' });

    res.json({ success: true });
  } catch (error) {
    logger.error('Error deleting device type:', error);
    res.status(500).json({ error: 'حدث خطأ في حذف نوع الجهاز' });
  }
};

// Get all devices
exports.getAll = async (req, res) => {
  try {
    const { device_type_id, status } = req.query;
    
    let query = `
      SELECT d.*, dt.name as device_type, dt.name_ar as device_type_ar, dt.icon,
        (SELECT e.full_name FROM device_assignments da 
         JOIN employees e ON da.employee_id = e.id 
         WHERE da.device_id = d.id AND da.is_current = true LIMIT 1) as assigned_to,
        (SELECT da.assigned_date FROM device_assignments da
         WHERE da.device_id = d.id AND da.is_current = true LIMIT 1) as assigned_date,
        (SELECT da.id FROM device_assignments da
         WHERE da.device_id = d.id AND da.is_current = true LIMIT 1) as current_assignment_id,
        (SELECT ac.computer_name FROM ad_computers ac
         JOIN device_assignments da ON da.employee_id = ac.assigned_employee_id
         WHERE da.device_id = d.id AND da.is_current = true LIMIT 1) as computer_name
      FROM devices d
      JOIN device_types dt ON d.device_type_id = dt.id
      WHERE d.is_active = true
    `;
    
    const params = [];
    let paramIndex = 1;
    
    if (device_type_id) {
      query += ` AND d.device_type_id = $${paramIndex}`;
      params.push(device_type_id);
      paramIndex++;
    }
    
    if (status) {
      query += ` AND d.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }
    
    query += ' ORDER BY d.created_at DESC';
    
    const pag = paginate(req.query);
    if (pag) {
      const countParams = [...params];
      let countQuery = 'SELECT COUNT(*) FROM devices d WHERE d.is_active = true';
      let ci = 1;
      if (device_type_id) { countQuery += ` AND d.device_type_id = $${ci++}`; }
      if (status) { countQuery += ` AND d.status = $${ci++}`; }
      const countResult = await pool.query(countQuery, countParams);
      query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(pag.limit, pag.offset);
      const result = await pool.query(query, params);
      return res.json(paginatedResponse(result.rows, parseInt(countResult.rows[0].count), pag.page, pag.pageSize));
    }
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching devices:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب الأجهزة' });
  }
};

// Get single device
exports.getById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT d.*, dt.name as device_type, dt.name_ar as device_type_ar, dt.icon
      FROM devices d
      JOIN device_types dt ON d.device_type_id = dt.id
      WHERE d.id = $1 AND d.is_active = true
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'الجهاز غير موجود' });
    }
    
    // Get current assignment
    const assignment = await pool.query(`
      SELECT da.*, e.full_name as employee_name, e.employee_code, dep.name as department_name
      FROM device_assignments da
      JOIN employees e ON da.employee_id = e.id
      LEFT JOIN departments dep ON e.department_id = dep.id
      WHERE da.device_id = $1 AND da.is_current = true
    `, [id]);
    
    // Decrypt sensitive assignment fields
    if (assignment.rows[0]) {
      assignment.rows[0].windows_password = decrypt(assignment.rows[0].windows_password);
      assignment.rows[0].email_password = decrypt(assignment.rows[0].email_password);
    }

    // Get assignment history
    const history = await pool.query(`
      SELECT da.*, e.full_name as employee_name
      FROM device_assignments da
      JOIN employees e ON da.employee_id = e.id
      WHERE da.device_id = $1
      ORDER BY da.assigned_date DESC
    `, [id]);
    
    // Decrypt sensitive fields in history
    history.rows.forEach(row => {
      row.windows_password = decrypt(row.windows_password);
      row.email_password = decrypt(row.email_password);
    });
    
    // Get maintenance records
    const maintenance = await pool.query(`
      SELECT * FROM maintenance_records
      WHERE device_id = $1
      ORDER BY start_date DESC
    `, [id]);

    const deviceData = result.rows[0];

    // Enrich with AD specs if cpu/ram not in devices table
    let adSpecs = {};
    if ((!deviceData.cpu || !deviceData.ram) && deviceData.serial_number) {
      try {
        const adResult = await pool.query(
          `SELECT processor, ram_gb, os, ip_address, mac_address
           FROM ad_computers_cache WHERE serial_number = $1 LIMIT 1`,
          [deviceData.serial_number]
        );
        if (adResult.rows.length > 0) {
          const r = adResult.rows[0];
          adSpecs = {
            cpu: deviceData.cpu || r.processor || null,
            ram: deviceData.ram || (r.ram_gb ? `${r.ram_gb} GB` : null),
            os: deviceData.os || r.os || null,
            ip_address: deviceData.ip_address || r.ip_address || null,
            mac_address: deviceData.mac_address || r.mac_address || null,
          };
        }
      } catch (e) { /* ignore */ }
    }
    
    res.json({
      ...deviceData,
      ...adSpecs,
      current_assignment: assignment.rows[0] || null,
      assignment_history: history.rows,
      maintenance_records: maintenance.rows
    });
  } catch (error) {
    logger.error('Error fetching device:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب الجهاز' });
  }
};

// Create device
exports.create = async (req, res) => {
  try {
    const { 
      device_type_id, asset_tag, brand, model, serial_number,
      cpu, ram, storage, os, ip_address, mac_address,
      purchase_date, warranty_end, purchase_price, supplier,
      status, condition, location, notes
    } = req.body;
    
    if (!device_type_id) {
      return res.status(400).json({ error: 'نوع الجهاز مطلوب' });
    }

    // Check if a device with the same asset_tag or serial_number already exists (including soft-deleted)
    let existing = null;
    if (asset_tag) {
      const r = await pool.query('SELECT * FROM devices WHERE asset_tag = $1', [asset_tag]);
      if (r.rows.length > 0) existing = r.rows[0];
    }
    if (!existing && serial_number) {
      const r = await pool.query('SELECT * FROM devices WHERE serial_number = $1', [serial_number]);
      if (r.rows.length > 0) existing = r.rows[0];
    }

    // If found → reactivate & update instead of failing
    if (existing) {
      const result = await pool.query(
        `UPDATE devices SET
          device_type_id = $1, asset_tag = $2, brand = $3, model = $4, serial_number = $5,
          cpu = $6, ram = $7, storage = $8, os = $9, ip_address = $10, mac_address = $11,
          purchase_date = $12, warranty_end = $13, purchase_price = $14, supplier = $15,
          status = $16, condition = $17, location = $18, notes = $19,
          is_active = true, updated_at = NOW()
        WHERE id = $20 RETURNING *`,
        [
          device_type_id, asset_tag, brand, model, serial_number,
          cpu, ram, storage, os, ip_address, mac_address,
          purchase_date || null, warranty_end || null, purchase_price || null, supplier,
          status || 'available', condition || existing.condition || 'good', location, notes,
          existing.id
        ]
      );
      res.status(200).json(result.rows[0]);
      logActivity(req, ACTIONS.CREATE, ENTITIES.DEVICE, existing.id,
        `${brand || ''} ${model || ''} - ${asset_tag || 'بدون رقم'}`,
        `تم إعادة تفعيل/تحديث جهاز موجود`);
      return;
    }
    
    const result = await pool.query(
      `INSERT INTO devices (
        device_type_id, asset_tag, brand, model, serial_number,
        cpu, ram, storage, os, ip_address, mac_address,
        purchase_date, warranty_end, purchase_price, supplier,
        status, condition, location, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
       RETURNING *`,
      [
        device_type_id, asset_tag, brand, model, serial_number,
        cpu, ram, storage, os, ip_address, mac_address,
        purchase_date || null, warranty_end || null, purchase_price || null, supplier,
        status || 'available', condition || 'good', location, notes
      ]
    );
    
    res.status(201).json(result.rows[0]);
    
    // Log activity
    logActivity(req, ACTIONS.CREATE, ENTITIES.DEVICE, result.rows[0].id, 
      `${brand || ''} ${model || ''} - ${asset_tag || 'بدون رقم'}`, 
      `تم إضافة جهاز جديد`);
  } catch (error) {
    logger.error('Error creating device:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'رقم الأصل (Asset Tag) موجود مسبقاً' });
    }
    res.status(500).json({ error: 'حدث خطأ في إنشاء الجهاز' });
  }
};

// Update device
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      device_type_id, asset_tag, brand, model, serial_number,
      cpu, ram, storage, os, ip_address, mac_address,
      purchase_date, warranty_end, purchase_price, supplier,
      status, condition, location, notes
    } = req.body;
    
    const result = await pool.query(
      `UPDATE devices SET
        device_type_id = $1, asset_tag = $2, brand = $3, model = $4, serial_number = $5,
        cpu = $6, ram = $7, storage = $8, os = $9, ip_address = $10, mac_address = $11,
        purchase_date = $12, warranty_end = $13, purchase_price = $14, supplier = $15,
        status = $16, condition = $17, location = $18, notes = $19, updated_at = CURRENT_TIMESTAMP
       WHERE id = $20 AND is_active = true
       RETURNING *`,
      [
        device_type_id, asset_tag, brand, model, serial_number,
        cpu, ram, storage, os, ip_address, mac_address,
        purchase_date || null, warranty_end || null, purchase_price || null, supplier,
        status, condition, location, notes, id
      ]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'الجهاز غير موجود' });
    }
    
    // Log activity
    logActivity(req, ACTIONS.UPDATE, ENTITIES.DEVICE, id, 
      `${brand || ''} ${model || ''} - ${asset_tag || 'بدون رقم'}`, 
      `تم تعديل بيانات الجهاز`);
    
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Error updating device:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'رقم الأصل (Asset Tag) موجود مسبقاً' });
    }
    res.status(500).json({ error: 'حدث خطأ في تحديث الجهاز' });
  }
};

// Delete device (soft delete)
// Sync hardware specs from AD cache → existing device (match by asset_tag = computer_name)
exports.syncSpecsFromAD = async (req, res) => {
  try {
    const { id } = req.params;

    // Get the device
    const dev = await pool.query('SELECT * FROM devices WHERE id = $1 AND is_active = true', [id]);
    if (dev.rows.length === 0) return res.status(404).json({ error: 'الجهاز غير موجود' });
    const device = dev.rows[0];

    if (!device.asset_tag) return res.status(400).json({ error: 'الجهاز ليس له asset_tag للبحث في AD' });

    // Find matching AD cache record
    const ad = await pool.query(
      `SELECT processor, ram_gb, disk_size_gb, os, ip_address, mac_address
       FROM ad_computers_cache
       WHERE computer_name = $1 AND processor IS NOT NULL
       LIMIT 1`,
      [device.asset_tag]
    );

    if (ad.rows.length === 0) return res.status(404).json({ error: 'لم يتم العثور على مواصفات في AD لهذا الجهاز' });

    const s = ad.rows[0];
    const result = await pool.query(
      `UPDATE devices SET
        cpu        = COALESCE(NULLIF($1,''), cpu),
        ram        = COALESCE(NULLIF($2,''), ram),
        storage    = COALESCE(NULLIF($3,''), storage),
        os         = COALESCE(NULLIF($4,''), os),
        ip_address = COALESCE(NULLIF($5,''), ip_address),
        mac_address= COALESCE(NULLIF($6,''), mac_address),
        updated_at = NOW()
       WHERE id = $7 RETURNING *`,
      [
        s.processor || '',
        s.ram_gb ? `${s.ram_gb} GB` : '',
        s.disk_size_gb ? `${s.disk_size_gb} GB` : '',
        s.os || '',
        s.ip_address || '',
        s.mac_address || '',
        id
      ]
    );

    logActivity(req, ACTIONS.UPDATE, ENTITIES.DEVICE, id,
      `${device.brand || ''} ${device.model || ''} - ${device.asset_tag}`,
      'تم تحديث المواصفات من AD');

    res.json({ message: 'تم تحديث المواصفات بنجاح', device: result.rows[0] });
  } catch (error) {
    logger.error('syncSpecsFromAD error:', error);
    res.status(500).json({ error: 'خطأ في تحديث المواصفات' });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if device is assigned
    const assignmentCheck = await pool.query(
      'SELECT COUNT(*) FROM device_assignments WHERE device_id = $1 AND is_current = true',
      [id]
    );
    
    if (parseInt(assignmentCheck.rows[0].count) > 0) {
      return res.status(400).json({ error: 'لا يمكن حذف الجهاز لأنه مسلم لموظف' });
    }
    
    const result = await pool.query(
      'UPDATE devices SET is_active = false, deleted_at = NOW(), updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'الجهاز غير موجود' });
    }
    
    // Log activity
    const device = result.rows[0];
    logActivity(req, ACTIONS.DELETE, ENTITIES.DEVICE, id, 
      `${device.brand || ''} ${device.model || ''} - ${device.asset_tag || 'بدون رقم'}`, 
      `تم حذف الجهاز`);
    
    res.json({ message: 'تم حذف الجهاز بنجاح' });
  } catch (error) {
    logger.error('Error deleting device:', error);
    res.status(500).json({ error: 'حدث خطأ في حذف الجهاز' });
  }
};

// Assign device to employee
exports.assignDevice = async (req, res) => {
  const client = await pool.connect();
  try {
    const { device_id, employee_id, windows_username, windows_password, email_account, email_password, assigned_by, notes, computer_name, assigned_date } = req.body;
    
    // Check if device exists and is available
    const deviceCheck = await client.query(
      'SELECT * FROM devices WHERE id = $1 AND is_active = true',
      [device_id]
    );
    
    if (deviceCheck.rows.length === 0) {
      return res.status(404).json({ error: 'الجهاز غير موجود' });
    }
    
    if (deviceCheck.rows[0].status === 'assigned') {
      return res.status(400).json({ error: 'الجهاز مسلم لموظف آخر' });
    }
    
    await client.query('BEGIN');
    
    // Create assignment (encrypt sensitive fields)
    const result = await client.query(
      `INSERT INTO device_assignments (device_id, employee_id, assigned_date, windows_username, windows_password, email_account, email_password, assigned_by, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [device_id, employee_id, assigned_date || new Date().toISOString().split('T')[0], windows_username, encrypt(windows_password), email_account, encrypt(email_password), assigned_by, notes]
    );
    
    // Update device status
    await client.query(
      'UPDATE devices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['assigned', device_id]
    );

    // Link computer name in ad_computers if provided
    if (computer_name && computer_name.trim() && employee_id) {
      await client.query(`
        INSERT INTO ad_computers (computer_name, assigned_employee_id, updated_at)
        VALUES ($1, $2, NOW())
        ON CONFLICT (computer_name)
        DO UPDATE SET assigned_employee_id = $2, updated_at = NOW()
      `, [computer_name.trim().toUpperCase(), employee_id]);
    }
    
    await client.query('COMMIT');

    // Fetch employee name for n8n payload (non-blocking)
    const empRow = await pool.query('SELECT full_name, email FROM employees WHERE id = $1', [employee_id]).catch(() => ({ rows: [] }));
    const empName = empRow.rows[0]?.full_name || '';
    triggerN8n('device_assigned', {
      assignment_id: result.rows[0].id,
      device_id,
      employee_id,
      employee_name: empName,
      employee_email: empRow.rows[0]?.email || '',
      computer_name: computer_name || null,
      assigned_date: assigned_date || new Date().toISOString().split('T')[0],
      brand: deviceCheck.rows[0].brand,
      model: deviceCheck.rows[0].model,
      asset_tag: deviceCheck.rows[0].asset_tag
    });

    res.status(201).json(result.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Error assigning device:', error);
    res.status(500).json({ error: 'حدث خطأ في تسليم الجهاز' });
  } finally {
    client.release();
  }
};

// Return device
exports.returnDevice = async (req, res) => {
  const client = await pool.connect();
  try {
    const { assignment_id, notes } = req.body;
    
    // Get assignment
    const assignment = await client.query(
      'SELECT * FROM device_assignments WHERE id = $1 AND is_current = true',
      [assignment_id]
    );
    
    if (assignment.rows.length === 0) {
      return res.status(404).json({ error: 'التسليم غير موجود' });
    }
    
    await client.query('BEGIN');
    
    // Update assignment
    await client.query(
      `UPDATE device_assignments SET is_current = false, returned_date = CURRENT_DATE, 
       notes = COALESCE(notes, '') || $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [notes ? '\n' + notes : '', assignment_id]
    );
    
    // Update device status
    await client.query(
      'UPDATE devices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['available', assignment.rows[0].device_id]
    );
    
    await client.query('COMMIT');
    res.json({ message: 'تم استرجاع الجهاز بنجاح' });
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Error returning device:', error);
    res.status(500).json({ error: 'حدث خطأ في استرجاع الجهاز' });
  } finally {
    client.release();
  }
};

// Get device stats
exports.getStats = async (req, res) => {
  try {
    // Total devices by type
    const byType = await pool.query(`
      SELECT dt.name, dt.name_ar, COUNT(d.id) as count
      FROM device_types dt
      LEFT JOIN devices d ON dt.id = d.device_type_id AND d.is_active = true
      GROUP BY dt.id, dt.name, dt.name_ar
      ORDER BY count DESC
    `);
    
    // Devices by status
    const byStatus = await pool.query(`
      SELECT status, COUNT(*) as count
      FROM devices
      WHERE is_active = true
      GROUP BY status
    `);
    
    // Total stats
    const totals = await pool.query(`
      SELECT 
        COUNT(*) as total_devices,
        COUNT(CASE WHEN status = 'available' THEN 1 END) as available,
        COUNT(CASE WHEN status = 'assigned' THEN 1 END) as assigned,
        COUNT(CASE WHEN status = 'maintenance' THEN 1 END) as in_maintenance
      FROM devices
      WHERE is_active = true
    `);
    
    res.json({
      by_type: byType.rows,
      by_status: byStatus.rows,
      totals: totals.rows[0]
    });
  } catch (error) {
    logger.error('Error fetching device stats:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب الإحصائيات' });
  }
};

// Export devices to Excel
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const path = require('path');

exports.exportToExcel = async (req, res) => {
  try {
    const { device_type_id, status } = req.query;
    
    let query = `
      SELECT d.*, dt.name as device_type, dt.name_ar as device_type_ar,
        (SELECT e.full_name FROM device_assignments da 
         JOIN employees e ON da.employee_id = e.id 
         WHERE da.device_id = d.id AND da.is_current = true LIMIT 1) as assigned_to
      FROM devices d
      JOIN device_types dt ON d.device_type_id = dt.id
      WHERE d.is_active = true
    `;
    
    const params = [];
    let paramIndex = 1;
    
    if (device_type_id) {
      query += ` AND d.device_type_id = $${paramIndex}`;
      params.push(device_type_id);
      paramIndex++;
    }
    
    if (status) {
      query += ` AND d.status = $${paramIndex}`;
      params.push(status);
    }
    
    query += ' ORDER BY d.created_at DESC';
    
    const result = await pool.query(query, params);
    const devices = result.rows;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'IT Inventory System';
    workbook.created = new Date();
    
    const worksheet = workbook.addWorksheet('الأجهزة', {
      properties: { tabColor: { argb: '3B82F6' } },
      views: [{ rightToLeft: true }]
    });

    worksheet.columns = [
      { header: 'Asset Tag', key: 'asset_tag', width: 15 },
      { header: 'نوع الجهاز', key: 'device_type_ar', width: 20 },
      { header: 'الشركة المصنعة', key: 'brand', width: 20 },
      { header: 'الموديل', key: 'model', width: 25 },
      { header: 'Serial Number', key: 'serial_number', width: 25 },
      { header: 'المعالج', key: 'cpu', width: 30 },
      { header: 'الذاكرة', key: 'ram', width: 12 },
      { header: 'التخزين', key: 'storage', width: 15 },
      { header: 'نظام التشغيل', key: 'os', width: 20 },
      { header: 'الحالة', key: 'status', width: 12 },
      { header: 'مسلم لـ', key: 'assigned_to', width: 25 }
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFF' }, size: 12 };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '3B82F6' }
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 25;

    devices.forEach((device, index) => {
      const statusText = {
        'available': 'متاح',
        'assigned': 'مسلم',
        'maintenance': 'صيانة'
      }[device.status] || device.status;

      const row = worksheet.addRow({
        asset_tag: device.asset_tag || '-',
        device_type_ar: device.device_type_ar || device.device_type,
        brand: device.brand || '-',
        model: device.model || '-',
        serial_number: device.serial_number || '-',
        cpu: device.cpu || '-',
        ram: device.ram || '-',
        storage: device.storage || '-',
        os: device.os || '-',
        status: statusText,
        assigned_to: device.assigned_to || '-'
      });

      if (index % 2 === 0) {
        row.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'F3F4F6' }
        };
      }

      if (device.status === 'assigned') {
        row.getCell('status').font = { color: { argb: '16A34A' }, bold: true };
      } else if (device.status === 'maintenance') {
        row.getCell('status').font = { color: { argb: 'DC2626' }, bold: true };
      }

      row.alignment = { vertical: 'middle', horizontal: 'center' };
    });

    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin', color: { argb: 'D1D5DB' } },
          left: { style: 'thin', color: { argb: 'D1D5DB' } },
          bottom: { style: 'thin', color: { argb: 'D1D5DB' } },
          right: { style: 'thin', color: { argb: 'D1D5DB' } }
        };
      });
    });

    worksheet.addRow([]);
    const totalRow = worksheet.addRow({
      asset_tag: 'الإجمالي',
      device_type_ar: `${devices.length} جهاز`,
      status: `متاح: ${devices.filter(d => d.status === 'available').length} | مسلم: ${devices.filter(d => d.status === 'assigned').length}`
    });
    totalRow.font = { bold: true, size: 12 };
    totalRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'E5E7EB' }
    };

    const date = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=devices_${date}.xlsx`);

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    logger.error('Error exporting devices to Excel:', error);
    res.status(500).json({ error: 'حدث خطأ في تصدير الملف' });
  }
};

// Export devices to PDF
exports.exportToPDF = async (req, res) => {
  try {
    const { device_type_id, status, title } = req.query;
    const reportTitle = title || 'تقرير الأجهزة';
    
    let query = `
      SELECT d.*, dt.name_ar as device_type_ar,
        (SELECT e.full_name FROM device_assignments da 
         JOIN employees e ON da.employee_id = e.id 
         WHERE da.device_id = d.id AND da.is_current = true LIMIT 1) as assigned_to
      FROM devices d
      JOIN device_types dt ON d.device_type_id = dt.id
      WHERE d.is_active = true
    `;
    
    const params = [];
    let paramIndex = 1;
    
    if (device_type_id) {
      query += ` AND d.device_type_id = $${paramIndex}`;
      params.push(device_type_id);
      paramIndex++;
    }
    
    if (status) {
      query += ` AND d.status = $${paramIndex}`;
      params.push(status);
    }
    
    query += ' ORDER BY d.created_at DESC';
    
    const result = await pool.query(query, params);
    const devices = result.rows;

    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    const fontPath = path.join(__dirname, '../fonts/Tajawal-Regular.ttf');
    const fontBoldPath = path.join(__dirname, '../fonts/Tajawal-Bold.ttf');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=devices_${new Date().toISOString().split('T')[0]}.pdf`);

    doc.pipe(res);

    try {
      doc.registerFont('Arabic', fontPath);
      doc.registerFont('ArabicBold', fontBoldPath);
    } catch (fontError) {
      logger.warn('Arabic font not found, using default');
    }

    // Header
    doc.font('ArabicBold').fontSize(20).fillColor('#1e40af')
       .text(reportTitle, { align: 'center' });
    doc.moveDown(0.5);
    doc.font('Arabic').fontSize(10).fillColor('#6b7280')
       .text(`تاريخ التقرير: ${new Date().toLocaleDateString('ar-SA')}`, { align: 'center' });
    doc.moveDown(1);

    // Summary
    const stats = {
      total: devices.length,
      available: devices.filter(d => d.status === 'available').length,
      assigned: devices.filter(d => d.status === 'assigned').length,
      maintenance: devices.filter(d => d.status === 'maintenance').length
    };

    doc.fontSize(12).fillColor('#374151');
    doc.text(`إجمالي الأجهزة: ${stats.total} | متاح: ${stats.available} | مسلم: ${stats.assigned} | صيانة: ${stats.maintenance}`, 
      { align: 'right' });
    doc.moveDown(1);

    // Table
    devices.forEach((device, index) => {
      if (doc.y > 700) {
        doc.addPage();
      }

      const statusText = {
        'available': 'متاح',
        'assigned': 'مسلم',
        'maintenance': 'صيانة'
      }[device.status] || device.status;

      doc.fontSize(10).fillColor('#1f2937');
      doc.text(`${device.asset_tag || 'N/A'} - ${device.device_type_ar} - ${device.brand} ${device.model}`, { align: 'right' });
      doc.fontSize(8).fillColor('#6b7280');
      doc.text(`الحالة: ${statusText}${device.assigned_to ? ' | مسلم لـ: ' + device.assigned_to : ''}`, { align: 'right' });
      doc.moveDown(0.5);
    });

    doc.end();

  } catch (error) {
    logger.error('Error exporting devices to PDF:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'حدث خطأ في تصدير الملف' });
    }
  }
};
