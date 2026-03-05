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

    // Seed default setting rows (INSERT if not exists)
    const defaults = [
      // ── Active Directory ──────────────────────────────────────
      ['ad_url',            '',  'AD Server URL',           'مثال: ldap://192.168.1.10',                          'text',     'ad',      1],
      ['ad_base_dn',        '',  'Base DN',                 'مثال: DC=company,DC=local',                          'text',     'ad',      2],
      ['ad_admin_user',     '',  'Admin User DN',           'مثال: CN=admin,DC=company,DC=local',                  'text',     'ad',      3],
      ['ad_admin_pass',     '',  'Admin Password',          'كلمة مرور حساب الأدمن في الـ AD',                    'password', 'ad',      4],
      ['ad_users_ou',       '',  'Users OU',                'الـ OU اللي هيتحط فيها اليوزر الجديد',               'text',     'ad',      5],
      ['ad_default_groups', '',  'Default Groups',          'الجروبات الافتراضية (فصلها بفاصلة: IT,Domain Users)', 'text',     'ad',      6],
      // ── cPanel ───────────────────────────────────────────────
      ['cpanel_url',        '',  'cPanel URL',              'مثال: https://mail.company.com:2083',                 'text',     'cpanel',  1],
      ['cpanel_user',       '',  'cPanel Username',         'اسم المستخدم في لوحة cPanel',                        'text',     'cpanel',  2],
      ['cpanel_token',      '',  'cPanel API Token',        'API Token من لوحة cPanel',                           'password', 'cpanel',  3],
      ['cpanel_domain',     '',  'Default Email Domain',    'مثال: company.com',                                  'text',     'cpanel',  4],
      ['cpanel_quota',      '1000', 'Email Quota (MB)',     'الحجم الافتراضي للإيميل بالـ MB',                    'text',     'cpanel',  5],
      // ── Email Format ─────────────────────────────────────────
      ['email_format',      '{firstname}.{lastname}', 'Email Format', 'متغيرات: {firstname} {lastname} {dept}',   'text',     'email',   1],
      ['email_domain',      '',  'Email Domain',            'الدومين الخاص بالإيميل',                             'text',     'email',   2],
      ['temp_password',     'Welcome@{year}', 'Temp Password Pattern', 'كلمة المرور المؤقتة للموظف الجديد',      'text',     'email',   3],
      ['welcome_email_en',  'Welcome to the team! Your account has been created.\n\nUsername: {username}\nEmail: {email}\nTemp Password: {password}\n\nPlease change your password on first login.', 'Welcome Email (EN)', '', 'textarea', 'email', 4],
      ['welcome_email_ar',  'أهلاً بك في الفريق! تم إنشاء حسابك بنجاح.\n\nاسم المستخدم: {username}\nالإيميل: {email}\nكلمة المرور المؤقتة: {password}\n\nيرجى تغيير كلمة المرور عند أول تسجيل دخول.', 'رسالة الترحيب (AR)', '', 'textarea', 'email', 5],
      // ── General ──────────────────────────────────────────────
      ['auto_create_ad',    'false', 'Auto-create AD User',   'إنشاء اليوزر في الـ AD تلقائياً',                 'boolean',  'general', 1],
      ['auto_create_email', 'false', 'Auto-create Email',     'إنشاء الإيميل في cPanel تلقائياً',                'boolean',  'general', 2],
      ['auto_send_welcome', 'false', 'Auto-send Welcome Email', 'إرسال إيميل الترحيب للموظف الجديد',             'boolean',  'general', 3],
    ];

    for (const [key, value, label, description, setting_type, category, sort_order] of defaults) {
      await pool.query(`
        INSERT INTO onboarding_settings (key, value, label, description, setting_type, category, sort_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (key) DO NOTHING
      `, [key, value, label, description, setting_type, category, sort_order]);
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

    console.log('✅ Onboarding tables ready');
  } catch (err) {
    console.error('❌ initOnboarding error:', err.message);
  }
};
