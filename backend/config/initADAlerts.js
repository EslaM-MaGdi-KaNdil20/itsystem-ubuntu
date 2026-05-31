const pool = require('./database');

async function initADAlerts() {
  try {
    // Table: ad_computer_errors — stores all reported/detected errors
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ad_computer_errors (
        id               SERIAL PRIMARY KEY,
        computer_name    VARCHAR(255) NOT NULL,
        error_type       VARCHAR(100) NOT NULL,
        severity         VARCHAR(20)  DEFAULT 'warning',
        title            VARCHAR(255) NOT NULL,
        details          TEXT,
        is_resolved      BOOLEAN      DEFAULT false,
        resolved_at      TIMESTAMP,
        resolved_by      VARCHAR(255),
        email_sent       BOOLEAN      DEFAULT false,
        notification_sent BOOLEAN     DEFAULT false,
        created_at       TIMESTAMP    DEFAULT NOW(),
        updated_at       TIMESTAMP    DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_ad_errors_computer ON ad_computer_errors(computer_name);
      CREATE INDEX IF NOT EXISTS idx_ad_errors_resolved ON ad_computer_errors(is_resolved);
      CREATE INDEX IF NOT EXISTS idx_ad_errors_created  ON ad_computer_errors(created_at DESC);
    `);

    // Table: ad_alert_settings — global alert configuration
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ad_alert_settings (
        id                         SERIAL PRIMARY KEY,
        email_alerts_enabled       BOOLEAN        DEFAULT true,
        email_recipients           TEXT           DEFAULT '',
        system_notifications       BOOLEAN        DEFAULT true,
        notify_offline_computers   BOOLEAN        DEFAULT true,
        offline_days_threshold     INTEGER        DEFAULT 30,
        notify_low_disk            BOOLEAN        DEFAULT true,
        low_disk_threshold_gb      DECIMAL(10,2)  DEFAULT 10,
        notify_agent_errors        BOOLEAN        DEFAULT true,
        notify_disabled_accounts   BOOLEAN        DEFAULT false,
        printer_alerts_email       BOOLEAN        DEFAULT true,
        check_interval_minutes     INTEGER        DEFAULT 60,
        created_at                 TIMESTAMP      DEFAULT NOW(),
        updated_at                 TIMESTAMP      DEFAULT NOW()
      )
    `);

    // Insert default settings row if none exists
    await pool.query(`
      INSERT INTO ad_alert_settings (id)
      SELECT 1
      WHERE NOT EXISTS (SELECT 1 FROM ad_alert_settings WHERE id = 1)
    `);

    console.log('✅ AD Alert tables created/verified');
  } catch (err) {
    console.error('❌ Error initializing AD alert tables:', err);
  }
}

module.exports = initADAlerts;
