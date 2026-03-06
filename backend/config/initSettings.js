const pool = require('./database');

async function initSettings() {
  try {
    // Table: notification_preferences — system-wide notification config
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notification_preferences (
        id                    SERIAL PRIMARY KEY,
        license_expiry        BOOLEAN DEFAULT true,
        warranty_expiry       BOOLEAN DEFAULT true,
        contract_expiry       BOOLEAN DEFAULT true,
        sla_breach            BOOLEAN DEFAULT true,
        server_health         BOOLEAN DEFAULT true,
        email_quota           BOOLEAN DEFAULT true,
        expiry_days_before    INTEGER DEFAULT 30,
        created_at            TIMESTAMPTZ DEFAULT NOW(),
        updated_at            TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Insert default row if none exists
    await pool.query(`
      INSERT INTO notification_preferences (id)
      SELECT 1
      WHERE NOT EXISTS (SELECT 1 FROM notification_preferences WHERE id = 1)
    `);

    // Table: security_settings — password policies & session config
    await pool.query(`
      CREATE TABLE IF NOT EXISTS security_settings (
        id                       SERIAL PRIMARY KEY,
        min_password_length      INTEGER DEFAULT 8,
        require_uppercase        BOOLEAN DEFAULT true,
        require_numbers          BOOLEAN DEFAULT true,
        require_special_chars    BOOLEAN DEFAULT false,
        session_timeout_minutes  INTEGER DEFAULT 480,
        max_login_attempts       INTEGER DEFAULT 5,
        created_at               TIMESTAMPTZ DEFAULT NOW(),
        updated_at               TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Insert default row if none exists
    await pool.query(`
      INSERT INTO security_settings (id)
      SELECT 1
      WHERE NOT EXISTS (SELECT 1 FROM security_settings WHERE id = 1)
    `);

    console.log('✅ Settings tables (notification_preferences, security_settings) created/verified');
  } catch (err) {
    console.error('❌ Error initializing settings tables:', err);
  }
}

module.exports = initSettings;
