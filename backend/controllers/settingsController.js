const pool = require('../config/database');
const logger = require('../utils/logger');

// ── Notification Preferences ──

exports.getNotificationPreferences = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM notification_preferences WHERE id = 1');
    res.json(result.rows[0] || {});
  } catch (error) {
    logger.error('Error fetching notification preferences:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب إعدادات الإشعارات' });
  }
};

exports.updateNotificationPreferences = async (req, res) => {
  try {
    const {
      license_expiry, warranty_expiry, contract_expiry,
      sla_breach, server_health, email_quota, expiry_days_before
    } = req.body;

    const result = await pool.query(`
      UPDATE notification_preferences SET
        license_expiry     = COALESCE($1, license_expiry),
        warranty_expiry    = COALESCE($2, warranty_expiry),
        contract_expiry    = COALESCE($3, contract_expiry),
        sla_breach         = COALESCE($4, sla_breach),
        server_health      = COALESCE($5, server_health),
        email_quota        = COALESCE($6, email_quota),
        expiry_days_before = COALESCE($7, expiry_days_before),
        updated_at         = NOW()
      WHERE id = 1
      RETURNING *
    `, [
      license_expiry     ?? null,
      warranty_expiry    ?? null,
      contract_expiry    ?? null,
      sla_breach         ?? null,
      server_health      ?? null,
      email_quota        ?? null,
      expiry_days_before ?? null
    ]);

    res.json({ message: 'تم حفظ إعدادات الإشعارات', settings: result.rows[0] });
  } catch (error) {
    logger.error('Error updating notification preferences:', error);
    res.status(500).json({ error: 'حدث خطأ في حفظ إعدادات الإشعارات' });
  }
};

// ── Security Settings ──

exports.getSecuritySettings = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM security_settings WHERE id = 1');
    res.json(result.rows[0] || {});
  } catch (error) {
    logger.error('Error fetching security settings:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب إعدادات الأمان' });
  }
};

exports.updateSecuritySettings = async (req, res) => {
  try {
    const {
      min_password_length, require_uppercase, require_numbers,
      require_special_chars, session_timeout_minutes, max_login_attempts
    } = req.body;

    // Validate ranges
    if (min_password_length != null && (min_password_length < 6 || min_password_length > 32)) {
      return res.status(400).json({ error: 'طول كلمة المرور يجب أن يكون بين 6 و 32' });
    }
    if (session_timeout_minutes != null && (session_timeout_minutes < 30 || session_timeout_minutes > 1440)) {
      return res.status(400).json({ error: 'مهلة الجلسة يجب أن تكون بين 30 و 1440 دقيقة' });
    }
    if (max_login_attempts != null && (max_login_attempts < 3 || max_login_attempts > 20)) {
      return res.status(400).json({ error: 'أقصى عدد محاولات يجب أن يكون بين 3 و 20' });
    }

    const result = await pool.query(`
      UPDATE security_settings SET
        min_password_length     = COALESCE($1, min_password_length),
        require_uppercase       = COALESCE($2, require_uppercase),
        require_numbers         = COALESCE($3, require_numbers),
        require_special_chars   = COALESCE($4, require_special_chars),
        session_timeout_minutes = COALESCE($5, session_timeout_minutes),
        max_login_attempts      = COALESCE($6, max_login_attempts),
        updated_at              = NOW()
      WHERE id = 1
      RETURNING *
    `, [
      min_password_length     ?? null,
      require_uppercase       ?? null,
      require_numbers         ?? null,
      require_special_chars   ?? null,
      session_timeout_minutes ?? null,
      max_login_attempts      ?? null
    ]);

    res.json({ message: 'تم حفظ إعدادات الأمان', settings: result.rows[0] });
  } catch (error) {
    logger.error('Error updating security settings:', error);
    res.status(500).json({ error: 'حدث خطأ في حفظ إعدادات الأمان' });
  }
};
