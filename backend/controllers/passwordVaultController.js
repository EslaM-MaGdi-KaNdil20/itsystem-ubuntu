const pool = require('../config/database');
const { logActivity, ACTIONS, ENTITIES } = require('./activityLogController');
const { encrypt, decrypt } = require('../utils/encryption');
const logger = require('../utils/logger');

// Get all passwords
exports.getAllPasswords = async (req, res) => {
  try {
    const { category, service_type, folder_id } = req.query;

    let query = 'SELECT pv.*, vf.name AS folder_name, vf.color AS folder_color, vf.icon AS folder_icon FROM password_vault pv LEFT JOIN vault_folders vf ON vf.id = pv.folder_id WHERE 1=1';
    const params = [];

    if (category) {
      params.push(category);
      query += ` AND pv.category = $${params.length}`;
    }
    if (service_type) {
      params.push(service_type);
      query += ` AND pv.service_type = $${params.length}`;
    }
    if (folder_id === 'none') {
      query += ` AND pv.folder_id IS NULL`;
    } else if (folder_id) {
      params.push(parseInt(folder_id, 10));
      query += ` AND pv.folder_id = $${params.length}`;
    }

    query += ' ORDER BY pv.title ASC';

    const result = await pool.query(query, params);

    // Mask passwords in list view — use /:id/reveal to get actual password
    result.rows.forEach(row => {
      row.password_encrypted = '••••••••';
    });

    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching passwords:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب كلمات المرور' });
  }
};

// Get password by ID
exports.getPasswordById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM password_vault WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'كلمة المرور غير موجودة' });
    }
    
    // Update last_used
    await pool.query('UPDATE password_vault SET last_used = CURRENT_TIMESTAMP WHERE id = $1', [id]);
    
    // Don't decrypt in normal getById — use /reveal
    result.rows[0].password_encrypted = '••••••••';
    
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Error fetching password:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب كلمة المرور' });
  }
};

// Reveal single password (decrypt on demand)
exports.revealPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT password_encrypted FROM password_vault WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'كلمة المرور غير موجودة' });
    }
    
    await pool.query('UPDATE password_vault SET last_used = CURRENT_TIMESTAMP WHERE id = $1', [id]);
    
    res.json({ password: decrypt(result.rows[0].password_encrypted) });
  } catch (error) {
    logger.error('Error revealing password:', error);
    res.status(500).json({ error: 'حدث خطأ في عرض كلمة المرور' });
  }
};

// Create password
exports.createPassword = async (req, res) => {
  try {
    const {
      title, username, password_encrypted, url, category, service_type, notes, tags, is_favorite, folder_id
    } = req.body;

    const result = await pool.query(`
      INSERT INTO password_vault (
        title, username, password_encrypted, url, category, service_type, notes, tags, is_favorite, folder_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      title, username, encrypt(password_encrypted), url, category, service_type, notes, tags,
      is_favorite || false, folder_id || null,
    ]);

    res.status(201).json({
      message: 'تم إضافة كلمة المرور بنجاح',
      password: result.rows[0]
    });

    // Log activity (don't log the password itself)
    logActivity(req, ACTIONS.CREATE, ENTITIES.PASSWORD, result.rows[0].id,
      title, `تم إضافة بيانات اعتماد جديدة: ${title}`);
  } catch (error) {
    logger.error('Error creating password:', error);
    res.status(500).json({ error: 'حدث خطأ في إضافة كلمة المرور' });
  }
};

// Update password
exports.updatePassword = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title, username, password_encrypted, url, category, service_type, notes, tags, is_favorite, folder_id
    } = req.body;

    // folder_id can be explicitly null (remove from folder) or a number
    const folderVal = Object.prototype.hasOwnProperty.call(req.body, 'folder_id')
      ? (folder_id === null || folder_id === '' ? null : parseInt(folder_id, 10))
      : undefined;

    const result = await pool.query(`
      UPDATE password_vault SET
        title = COALESCE($1, title),
        username = COALESCE($2, username),
        password_encrypted = COALESCE($3, password_encrypted),
        url = COALESCE($4, url),
        category = COALESCE($5, category),
        service_type = COALESCE($6, service_type),
        notes = COALESCE($7, notes),
        tags = COALESCE($8, tags),
        is_favorite = COALESCE($9, is_favorite),
        folder_id = CASE WHEN $10::boolean THEN $11::integer ELSE folder_id END,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $12
      RETURNING *
    `, [title, username, encrypt(password_encrypted), url, category, service_type, notes, tags, is_favorite,
        folderVal !== undefined, folderVal ?? null, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'كلمة المرور غير موجودة' });
    }

    // Log activity
    logActivity(req, ACTIONS.UPDATE, ENTITIES.PASSWORD, id,
      result.rows[0].title, `تم تحديث بيانات الاعتماد: ${result.rows[0].title}`);

    res.json({ message: 'تم تحديث كلمة المرور بنجاح', password: result.rows[0] });
  } catch (error) {
    logger.error('Error updating password:', error);
    res.status(500).json({ error: 'حدث خطأ في تحديث كلمة المرور' });
  }
};

// Delete password
exports.deletePassword = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get title before delete
    const pwd = await pool.query('SELECT title FROM password_vault WHERE id = $1', [id]);
    const pwdTitle = pwd.rows[0]?.title || `كلمة مرور #${id}`;
    
    await pool.query('DELETE FROM password_vault WHERE id = $1', [id]);
    
    // Log activity
    logActivity(req, ACTIONS.DELETE, ENTITIES.PASSWORD, id, 
      pwdTitle, `تم حذف بيانات الاعتماد: ${pwdTitle}`);
    
    res.json({ message: 'تم حذف كلمة المرور بنجاح' });
  } catch (error) {
    logger.error('Error deleting password:', error);
    res.status(500).json({ error: 'حدث خطأ في حذف كلمة المرور' });
  }
};

// Get password stats
exports.getPasswordStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) as total_passwords,
        COUNT(*) FILTER (WHERE is_favorite = true) as favorites,
        COUNT(DISTINCT category) as categories_count,
        COUNT(DISTINCT service_type) as service_types_count
      FROM password_vault
    `);
    
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Error fetching password stats:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب الإحصائيات' });
  }
};

// Get categories
exports.getCategories = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT category, COUNT(*) as count
      FROM password_vault
      WHERE category IS NOT NULL
      GROUP BY category
      ORDER BY category
    `);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching categories:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب التصنيفات' });
  }
};

// Toggle favorite
exports.toggleFavorite = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      UPDATE password_vault SET is_favorite = NOT is_favorite, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'كلمة المرور غير موجودة' });
    }
    
    res.json({ message: 'تم تحديث المفضلة', password: result.rows[0] });
  } catch (error) {
    logger.error('Error toggling favorite:', error);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// ── Vault Folders ─────────────────────────────────────────────────────────────

exports.getFolders = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT vf.*, COUNT(pv.id)::int AS entry_count
      FROM vault_folders vf
      LEFT JOIN password_vault pv ON pv.folder_id = vf.id
      GROUP BY vf.id
      ORDER BY vf.name
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.createFolder = async (req, res) => {
  try {
    const { name, color, icon } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Folder name is required.' });
    const { rows } = await pool.query(
      `INSERT INTO vault_folders (name, color, icon) VALUES ($1, $2, $3) RETURNING *`,
      [name.trim(), color || '#6366f1', icon || 'folder']
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateFolder = async (req, res) => {
  try {
    const { name, color, icon } = req.body;
    const { rows } = await pool.query(
      `UPDATE vault_folders SET name = COALESCE($1, name), color = COALESCE($2, color), icon = COALESCE($3, icon) WHERE id = $4 RETURNING *`,
      [name?.trim() || null, color || null, icon || null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Folder not found.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteFolder = async (req, res) => {
  try {
    // Entries in folder become unfoldered (ON DELETE SET NULL in schema)
    await pool.query(`DELETE FROM vault_folders WHERE id = $1`, [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.moveToFolder = async (req, res) => {
  try {
    const { folder_id } = req.body; // null = remove from folder
    const { rows } = await pool.query(
      `UPDATE password_vault SET folder_id = $1, updated_at = NOW() WHERE id = $2 RETURNING id`,
      [folder_id || null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Entry not found.' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
