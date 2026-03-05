const pool = require('../config/database');
const nodemailer = require('nodemailer');

// ── Helpers ───────────────────────────────────────────────────────────

/** Get all settings as a key→value map */
async function getSettingsMap() {
  const r = await pool.query('SELECT key, value FROM onboarding_settings ORDER BY category, sort_order');
  return Object.fromEntries(r.rows.map(row => [row.key, row.value]));
}

/** Replace template variables: {firstname}, {lastname}, {year}, {dept} */
function applyVars(template, vars) {
  if (!template) return '';
  return template
    .replace(/\{firstname\}/gi, vars.firstname || '')
    .replace(/\{lastname\}/gi,  vars.lastname  || '')
    .replace(/\{dept\}/gi,      vars.dept      || '')
    .replace(/\{year\}/gi,      vars.year      || new Date().getFullYear())
    .replace(/\{username\}/gi,  vars.username  || '')
    .replace(/\{email\}/gi,     vars.email     || '')
    .replace(/\{password\}/gi,  vars.password  || '');
}

/** Try to create AD user via ldapjs */
async function tryCreateAdUser(s, userData) {
  if (s.auto_create_ad !== 'true') return { status: 'skipped', msg: 'Auto AD creation disabled in settings' };
  if (!s.ad_url || !s.ad_admin_user || !s.ad_admin_pass) return { status: 'manual', msg: 'AD credentials not configured' };

  try {
    const ldap = require('ldapjs');
    return await new Promise((resolve) => {
      const client = ldap.createClient({ url: s.ad_url, timeout: 5000, connectTimeout: 5000 });
      client.on('error', (err) => resolve({ status: 'failed', msg: err.message }));
      client.bind(s.ad_admin_user, s.ad_admin_pass, (err) => {
        if (err) { client.destroy(); return resolve({ status: 'failed', msg: `Bind failed: ${err.message}` }); }
        const dn = `CN=${userData.cn},${s.ad_users_ou || s.ad_base_dn}`;
        const entry = {
          cn: userData.cn,
          sn: userData.lastname,
          givenName: userData.firstname,
          displayName: userData.cn,
          sAMAccountName: userData.username,
          userPrincipalName: `${userData.username}@${s.ad_base_dn?.replace(/DC=/gi,'').replace(/,/g,'.')}`,
          objectClass: ['top','person','organizationalPerson','user'],
          userAccountControl: '512',
          unicodePwd: Buffer.from(`"${userData.password}"`, 'utf16le'),
        };
        client.add(dn, entry, (addErr) => {
          if (addErr) { client.destroy(); return resolve({ status: 'failed', msg: addErr.message }); }
          // Add to default groups
          const groups = (s.ad_default_groups || '').split(',').map(g => g.trim()).filter(Boolean);
          if (!groups.length) { client.destroy(); return resolve({ status: 'completed', msg: 'User created in AD' }); }

          let done = 0;
          const tryNext = () => {
            if (done === groups.length) { client.destroy(); return resolve({ status: 'completed', msg: `User created + added to ${groups.length} groups` }); }
            const grp = groups[done++];
            client.modify(`CN=${grp},${s.ad_base_dn}`, [new ldap.Change({ operation: 'add', modification: { member: dn } })], () => tryNext());
          };
          tryNext();
        });
      });
    });
  } catch (e) {
    // ldapjs not installed?
    return { status: 'manual', msg: `ldapjs not available: ${e.message}` };
  }
}

/** Try to create cPanel email account */
async function tryCreateCpanelEmail(s, email, password) {
  if (s.auto_create_email !== 'true') return { status: 'skipped', msg: 'Auto email creation disabled in settings' };
  if (!s.cpanel_url || !s.cpanel_user || !s.cpanel_token) return { status: 'manual', msg: 'cPanel credentials not configured' };

  try {
    const https = require('https');
    const [user, domain] = email.split('@');
    const quota = parseInt(s.cpanel_quota) || 1000;
    const params = new URLSearchParams({ email: user, domain, password, quota });
    const url = `${s.cpanel_url.replace(/\/$/, '')}/execute/Email/add_pop?${params}`;

    return await new Promise((resolve) => {
      const options = { headers: { Authorization: `cpanel ${s.cpanel_user}:${s.cpanel_token}` }, rejectUnauthorized: false };
      https.get(url, options, (res) => {
        let data = '';
        res.on('data', d => data += d);
        res.on('end', () => {
          try {
            const j = JSON.parse(data);
            if (j.status === 1) resolve({ status: 'completed', msg: `Email created: ${email}` });
            else resolve({ status: 'failed', msg: j.errors?.[0] || 'cPanel error' });
          } catch { resolve({ status: 'failed', msg: 'Invalid cPanel response' }); }
        });
      }).on('error', (err) => resolve({ status: 'failed', msg: err.message }));
    });
  } catch (e) {
    return { status: 'failed', msg: e.message };
  }
}

/** Send welcome email */
async function trySendWelcome(s, toEmail, vars) {
  if (s.auto_send_welcome !== 'true') return { status: 'skipped', msg: 'Auto welcome email disabled' };
  if (!process.env.EMAIL_HOST) return { status: 'manual', msg: 'Email not configured in .env' };
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST, port: parseInt(process.env.EMAIL_PORT) || 465,
      secure: true, auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD }
    });
    const body = applyVars(s.welcome_email_ar || s.welcome_email_en, vars);
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: toEmail,
      subject: 'مرحباً بك في الفريق — بيانات حسابك',
      text: body
    });
    return { status: 'completed', msg: `Welcome email sent to ${toEmail}` };
  } catch (e) {
    return { status: 'failed', msg: e.message };
  }
}

// ══════════════════════════════════════════════════════════════
// Settings CRUD
// ══════════════════════════════════════════════════════════════

exports.getSettings = async (req, res) => {
  try {
    const r = await pool.query('SELECT * FROM onboarding_settings ORDER BY category, sort_order');
    res.json(r.rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.updateSettings = async (req, res) => {
  const { settings } = req.body; // [{key, value}, ...]
  try {
    for (const { key, value } of settings) {
      await pool.query(
        `UPDATE onboarding_settings SET value = $1, updated_at = NOW() WHERE key = $2`,
        [value, key]
      );
    }
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// ══════════════════════════════════════════════════════════════
// Templates CRUD
// ══════════════════════════════════════════════════════════════

exports.getTemplates = async (req, res) => {
  try {
    const r = await pool.query(`
      SELECT t.*, d.name_ar as dept_name
      FROM onboarding_templates t
      LEFT JOIN departments d ON d.id = t.department_id
      ORDER BY t.created_at DESC
    `);
    res.json(r.rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.createTemplate = async (req, res) => {
  const { name, department_id, ad_groups, email_format, notes } = req.body;
  try {
    const r = await pool.query(
      `INSERT INTO onboarding_templates (name, department_id, ad_groups, email_format, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [name, department_id || null, ad_groups, email_format, notes]
    );
    res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.updateTemplate = async (req, res) => {
  const { id } = req.params;
  const { name, department_id, ad_groups, email_format, notes } = req.body;
  try {
    const r = await pool.query(
      `UPDATE onboarding_templates SET name=$1, department_id=$2, ad_groups=$3,
       email_format=$4, notes=$5, updated_at=NOW() WHERE id=$6 RETURNING *`,
      [name, department_id || null, ad_groups, email_format, notes, id]
    );
    res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.deleteTemplate = async (req, res) => {
  try {
    await pool.query('DELETE FROM onboarding_templates WHERE id=$1', [req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// ══════════════════════════════════════════════════════════════
// Onboarding Requests
// ══════════════════════════════════════════════════════════════

exports.getRequests = async (req, res) => {
  try {
    const r = await pool.query(`
      SELECT r.*, e.full_name, e.job_title, d.name_ar as dept_name,
             u.full_name as created_by_name
      FROM onboarding_requests r
      LEFT JOIN employees e ON e.id = r.employee_id
      LEFT JOIN departments d ON d.id = e.department_id
      LEFT JOIN users u ON u.id = r.created_by
      ORDER BY r.created_at DESC
      LIMIT 100
    `);
    res.json(r.rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getRequest = async (req, res) => {
  try {
    const r = await pool.query('SELECT * FROM onboarding_requests WHERE id=$1', [req.params.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// ── Main: Execute Onboarding ──────────────────────────────────
exports.execute = async (req, res) => {
  const {
    // Employee data
    full_name, employee_code, job_title, department_id, phone, extension, hire_date, email: personalEmail, notes,
    // Account data
    username, email: workEmail, password, ad_groups_override,
  } = req.body;

  const steps = [];
  const log = (step_key, label, status, msg) => steps.push({ step_key, label, status, result: msg, executed_at: new Date() });

  try {
    const s = await getSettingsMap();

    // ── 1. Create employee in DB ──────────────────────────────
    const nameParts = full_name?.trim().split(' ') || [];
    const firstname = nameParts[0] || '';
    const lastname  = nameParts.slice(1).join(' ') || nameParts[0] || '';

    const empResult = await pool.query(`
      INSERT INTO employees (full_name, employee_code, job_title, department_id, phone, extension, hire_date, email, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id
    `, [full_name, employee_code || null, job_title, department_id || null, phone, extension, hire_date || null, personalEmail || workEmail, notes]);

    const employeeId = empResult.rows[0].id;
    log('create_employee', 'إنشاء سجل الموظف في قاعدة البيانات', 'completed', `Employee ID: ${employeeId}`);

    // ── 2. Resolve email address ──────────────────────────────
    let resolvedEmail = workEmail;
    if (!resolvedEmail) {
      const domain = s.email_domain || s.cpanel_domain;
      const format = s.email_format || '{firstname}.{lastname}';
      const dept   = req.body.dept_slug || '';
      resolvedEmail = applyVars(format, { firstname: firstname.toLowerCase(), lastname: lastname.toLowerCase(), dept }) + (domain ? `@${domain}` : '');
    }
    const resolvedPassword = applyVars(s.temp_password || 'Welcome@{year}', { year: new Date().getFullYear() });

    log('resolve_email', 'تحديد عنوان البريد الإلكتروني', 'completed', resolvedEmail);

    // ── 3. Create AD user ─────────────────────────────────────
    const adResult = await tryCreateAdUser(s, {
      cn: full_name, firstname, lastname,
      username: username || (firstname.toLowerCase() + '.' + lastname.toLowerCase()),
      password: password || resolvedPassword,
    });
    log('create_ad_user', 'إنشاء حساب Active Directory', adResult.status, adResult.msg);

    // ── 4. Create cPanel email ────────────────────────────────
    if (resolvedEmail.includes('@')) {
      const emailResult = await tryCreateCpanelEmail(s, resolvedEmail, password || resolvedPassword);
      log('create_email', `إنشاء حساب البريد: ${resolvedEmail}`, emailResult.status, emailResult.msg);
    } else {
      log('create_email', 'إنشاء حساب البريد', 'skipped', 'Email domain not configured');
    }

    // ── 5. Send welcome email ─────────────────────────────────
    if (personalEmail || (workEmail && workEmail !== resolvedEmail)) {
      const sendTo = personalEmail || workEmail;
      const welcomeResult = await trySendWelcome(s, sendTo, {
        firstname, lastname, username: username || firstname,
        email: resolvedEmail, password: password || resolvedPassword
      });
      log('send_welcome', 'إرسال رسالة الترحيب', welcomeResult.status, welcomeResult.msg);
    } else {
      log('send_welcome', 'إرسال رسالة الترحيب', 'skipped', 'No personal email provided');
    }

    // ── 6. Manual reminders ───────────────────────────────────
    if (adResult.status === 'manual' || adResult.status === 'skipped') {
      log('ad_manual', 'إنشاء يوزر في AD (يدوي)', 'manual',
        `أنشئ يوزر اسمه "${username || full_name}" في الـ OU: ${s.ad_users_ou || 'غير محدد'}`);
    }
    if (adResult.status === 'manual' || adResult.status === 'skipped' || adResult.status === 'completed') {
      const groups = ad_groups_override || s.ad_default_groups || '';
      if (groups) log('ad_groups', 'إضافة لمجموعات AD', adResult.status === 'completed' ? 'completed' : 'manual',
        `الجروبات: ${groups}`);
    }
    log('access_card', 'استلام بطاقة الدخول وتفعيلها', 'manual', 'يتم يدوياً من قسم الأمن');
    log('device_assign', 'تسليم جهاز للموظف', 'manual', 'من صفحة Device Assignments في السيستم');

    // ── Save request to DB ────────────────────────────────────
    const overallStatus = steps.every(s => s.status === 'completed') ? 'completed'
      : steps.some(s => s.status === 'failed') ? 'partial' : 'partial';

    const reqResult = await pool.query(`
      INSERT INTO onboarding_requests (employee_id, employee_name, status, steps, created_by, completed_at)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING id
    `, [employeeId, full_name, overallStatus, JSON.stringify(steps), req.user?.id, new Date()]);

    res.json({ request_id: reqResult.rows[0].id, employee_id: employeeId, status: overallStatus, steps });

  } catch (e) {
    console.error('onboarding execute:', e);
    res.status(500).json({ error: e.message, steps });
  }
};

// ── Preview: what email/username will be generated ────────────────
exports.preview = async (req, res) => {
  try {
    const s = await getSettingsMap();
    const { full_name, dept_slug } = req.query;
    const nameParts = (full_name || '').trim().split(' ');
    const firstname = nameParts[0]?.toLowerCase() || '';
    const lastname  = nameParts.slice(1).join(' ')?.toLowerCase() || '';
    const domain = s.email_domain || s.cpanel_domain;
    const format = s.email_format || '{firstname}.{lastname}';
    const emailLocal = applyVars(format, { firstname, lastname, dept: dept_slug || '' });
    const email = domain ? `${emailLocal}@${domain}` : emailLocal;
    const username = `${firstname}.${lastname}`;
    const password = applyVars(s.temp_password || 'Welcome@{year}', { year: new Date().getFullYear() });
    res.json({ email, username, password, ad_groups: s.ad_default_groups, ad_ou: s.ad_users_ou });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
