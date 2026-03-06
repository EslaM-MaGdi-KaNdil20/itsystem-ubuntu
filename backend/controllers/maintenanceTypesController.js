const pool = require('../config/database');
const logger = require('../utils/logger');

// Get all maintenance types
exports.getAll = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM maintenance_types ORDER BY id');
    res.json({ success: true, data: result.rows });
  } catch (error) {
    logger.error('Error fetching maintenance types:', error);
    res.status(500).json({ success: false, message: 'حدث خطأ في جلب أنواع الصيانة' });
  }
};

// Create maintenance type
exports.create = async (req, res) => {
  try {
    const { name, name_ar } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'الاسم الإنجليزي مطلوب' });
    }
    if (!name_ar || !name_ar.trim()) {
      return res.status(400).json({ success: false, message: 'الاسم العربي مطلوب' });
    }

    const result = await pool.query(
      'INSERT INTO maintenance_types (name, name_ar) VALUES ($1, $2) RETURNING *',
      [name.trim(), name_ar.trim()]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    logger.error('Error creating maintenance type:', error);
    res.status(500).json({ success: false, message: 'حدث خطأ في إضافة نوع الصيانة' });
  }
};

// Delete maintenance type
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM maintenance_types WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (error) {
    logger.error('Error deleting maintenance type:', error);
    res.status(500).json({ success: false, message: 'حدث خطأ في حذف نوع الصيانة' });
  }
};
