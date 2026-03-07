const pool = require('./database');

module.exports = async function initOnboarding() {
  try {
    // ── Settings table: all config stored in DB (AD, cPanel, email, etc.) ──
    await pool.query(`
      CREATE TABLE IF NOT EXISTS onboarding_settings (
        id           SERIAL PRIMARY KEY,
        key          VARCHAR(100) UNIQUE NOT NULL,
        value        TEXT,
        label        VARCHAR(255),
        description  TEXT,
        setting_type VARCHAR(50)  DEFAULT 'text',   -- text | password | boolean | select
        category     VARCHAR(50)  DEFAULT 'general', -- ad | cpanel | email | general
        sort_order   INTEGER      DEFAULT 0,
        updated_at   TIMESTAMP    DEFAULT NOW()
      )
    `);

    // Seed/update setting rows — INSERT new ones, UPDATE labels+descriptions for existing
    // NOTE: AD settings removed — Onboarding uses the existing ad_config table
    // NOTE: cPanel settings removed — Onboarding uses the existing hosting_config table
    const defaults = [
      // ── Email Format ─────────────────────────────────────────────────────────────────────────────
      ['email_format',
        'Auto Email Format',
        'How the new employee email is generated automatically.\nAvailable variables: {firstname} {lastname} {dept}\nExample: {firstname}.{lastname} → ahmed.ali\nExample: {firstname}{lastname} → ahmedali',
        'text', 'email', 1],
      ['email_domain',
        'Email Domain (if different from cPanel)',
        'Only set this if the email domain differs from the cPanel domain.\nLeave blank to use the same cpanel_domain.',
        'text', 'email', 2],
      ['temp_password',
        'Temporary Password Format',
        'The initial password sent to the new employee.\nVariables: {year} {firstname} {lastname}\nExample: Welcome@{year} → Welcome@2026\nMust contain uppercase + number + symbol.',
        'text', 'email', 3],
      ['welcome_email_en',
        'Welcome Email Body (English)',
        '',
        'textarea', 'email', 4],
      ['welcome_email_ar',
        'Welcome Email Body (Arabic)',
        '',
        'textarea', 'email', 5],
      // ── General ──────────────────────────────────────────────────────────────────────────────────
      ['auto_create_ad',
        'Auto-create user in Active Directory',
        'If enabled: connects to AD and creates the user automatically after confirmation.\nIf disabled: shows a manual reminder with the required credentials.',
        'boolean', 'general', 1],
      ['auto_create_email',
        'Auto-create mailbox in cPanel',
        'If enabled: connects to cPanel and creates the email account automatically.\nIf disabled: shows a manual reminder.',
        'boolean', 'general', 2],
      ['auto_send_welcome',
        'Auto-send welcome email to employee',
        'If enabled: sends a welcome email to the employee\'s personal address after onboarding completes.',
        'boolean', 'general', 3],
    ];

    for (const [key, label, description, setting_type, category, sort_order] of defaults) {
      // Default value for each key (keep existing values, only set if new row)
      const defaultValues = {
        'email_format':      '{firstname}.{lastname}',
        'temp_password':     'Welcome@{year}',
        'cpanel_quota':      '1000',
        'welcome_email_en':  'Welcome to the team! Your account has been created.\n\nUsername: {username}\nEmail: {email}\nTemp Password: {password}\n\nPlease change your password on first login.',
        'welcome_email_ar':  'أهلاً بك في الفريق! تم إنشاء حسابك بنجاح.\n\nاسم المستخدم: {username}\nالإيميل: {email}\nكلمة المرور المؤقتة: {password}\n\nيرجى تغيير كلمة المرور عند أول تسجيل دخول.',
        'auto_create_ad':    'false',
        'auto_create_email': 'false',
        'auto_send_welcome': 'false',
      };
      const defaultVal = defaultValues[key] ?? '';

      await pool.query(`
        INSERT INTO onboarding_settings (key, value, label, description, setting_type, category, sort_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (key) DO UPDATE SET
          label        = EXCLUDED.label,
          description  = EXCLUDED.description,
          setting_type = EXCLUDED.setting_type,
          category     = EXCLUDED.category,
          sort_order   = EXCLUDED.sort_order,
          updated_at   = NOW()
      `, [key, defaultVal, label, description, setting_type, category, sort_order]);
    }

    // ── Templates: per-department defaults ───────────────────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS onboarding_templates (
        id            SERIAL PRIMARY KEY,
        name          VARCHAR(255) NOT NULL,
        department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
        ad_groups     TEXT,        -- JSON array string: ["IT Staff", "Domain Users"]
        email_format  VARCHAR(100),
        default_devices TEXT,      -- JSON array of device type IDs to pre-assign
        notes         TEXT,
        is_default    BOOLEAN DEFAULT false,
        created_at    TIMESTAMP DEFAULT NOW(),
        updated_at    TIMESTAMP DEFAULT NOW()
      )
    `);

    // ── Onboarding Requests history ───────────────────────────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS onboarding_requests (
        id           SERIAL PRIMARY KEY,
        employee_id  INTEGER REFERENCES employees(id) ON DELETE SET NULL,
        employee_name VARCHAR(255),
        status       VARCHAR(50) DEFAULT 'pending',
        -- pending | running | completed | partial | failed
        steps        JSONB       DEFAULT '[]',
        -- [{step_key, label, status, result, executed_at}]
        created_by   INTEGER,
        created_at   TIMESTAMP DEFAULT NOW(),
        completed_at TIMESTAMP
      )
    `);

    await pool.query(`CREATE INDEX IF NOT EXISTS idx_onboarding_requests_employee ON onboarding_requests(employee_id)`);

    // Add dept_name column if missing (migration-safe)
    await pool.query(`
      ALTER TABLE onboarding_requests
      ADD COLUMN IF NOT EXISTS dept_name VARCHAR(255)
    `);
    await pool.query(`
      ALTER TABLE onboarding_requests
      ADD COLUMN IF NOT EXISTS job_title VARCHAR(255)
    `);

    console.log('✅ Onboarding tables ready');
  } catch (err) {
    console.error('❌ initOnboarding error:', err.message);
  }
};
