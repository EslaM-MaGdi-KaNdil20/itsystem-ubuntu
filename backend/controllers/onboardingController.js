const pool = require('../config/database');
const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

// ── Helpers ───────────────────────────────────────────────────────────

/** Get all settings as a key→value map (onboarding_settings + ad_config merged) */
async function getSettingsMap() {
  const r = await pool.query('SELECT key, value FROM onboarding_settings ORDER BY category, sort_order');
  const s = Object.fromEntries(r.rows.map(row => [row.key, row.value]));

  // Merge AD credentials from the existing ad_config table (single source of truth)
  try {
    const ad = await pool.query('SELECT server_url, base_dn, bind_dn, bind_password, use_ssl, port, users_ou, default_groups FROM ad_config WHERE id = 1');
    if (ad.rows.length > 0) {
      const c = ad.rows[0];
      const proto = c.use_ssl ? 'ldaps' : 'ldap';
      const port  = c.port || (c.use_ssl ? 636 : 389);
      s.ad_url          = `${proto}://${c.server_url.replace(/^ldaps?:\/\//, '')}:${port}`;
      s.ad_base_dn      = c.base_dn;
      s.ad_admin_user   = c.bind_dn;
      s.ad_admin_pass   = c.bind_password;
      s.ad_users_ou     = c.users_ou   || s.ad_users_ou     || c.base_dn;
      s.ad_default_groups = c.default_groups || s.ad_default_groups || '';
    }
  } catch (_) { /* ad_config may not exist */ }

  // Merge cPanel/hosting credentials from the existing hosting_config table
  try {
    const hc = await pool.query('SELECT server_url, port, username, api_token, cpanel_user, domain, use_ssl FROM hosting_config WHERE id = 1');
    if (hc.rows.length > 0) {
      const h = hc.rows[0];
      const proto = h.use_ssl ? 'https' : 'http';
      s.cpanel_url   = `${proto}://${h.server_url.replace(/^https?:\/\//, '')}:${h.port || 2083}`;
      s.cpanel_user  = h.cpanel_user || h.username;
      s.cpanel_token = h.api_token;
      if (h.domain) s.cpanel_domain = h.domain;
    }
  } catch (_) { /* hosting_config may not exist */ }

  return s;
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
      const client = ldap.createClient({ url: s.ad_url, timeout: 10000, connectTimeout: 10000, tlsOptions: { rejectUnauthorized: false } });
      client.on('error', (err) => resolve({ status: 'failed', msg: err.message }));
      client.bind(s.ad_admin_user, s.ad_admin_pass, (err) => {
        if (err) { client.destroy(); return resolve({ status: 'failed', msg: `Bind failed: ${err.message}` }); }
        const ouPart = s.ad_users_ou || s.ad_base_dn;
        const dn = `CN=${userData.cn},${ouPart}`;
        const domain = s.ad_base_dn?.replace(/DC=/gi,'').replace(/,/g,'.') || '';
        const entry = {
          cn: userData.cn,
          sn: userData.lastname || userData.firstname,
          givenName: userData.firstname,
          displayName: userData.cn,
          sAMAccountName: userData.username,
          userPrincipalName: `${userData.username}@${domain}`,
          objectClass: ['top','person','organizationalPerson','user'],
          userAccountControl: '512',
          unicodePwd: Buffer.from(`"${userData.password}"`, 'utf16le'),
        };
        try {
          client.add(dn, entry, (addErr) => {
            if (addErr) { client.destroy(); return resolve({ status: 'failed', msg: addErr.message }); }
            // Add to default groups
            const groups = (s.ad_default_groups || '').split(',').map(g => g.trim()).filter(Boolean);
            if (!groups.length) { client.destroy(); return resolve({ status: 'completed', msg: 'User created in AD' }); }

            let done = 0;
            const tryNext = () => {
              if (done === groups.length) { client.destroy(); return resolve({ status: 'completed', msg: `User created + added to ${groups.length} groups` }); }
              const grp = groups[done++];
              try {
                client.modify(`CN=${grp},${s.ad_base_dn}`, [new ldap.Change({ operation: 'add', modification: { member: dn } })], () => tryNext());
              } catch (modErr) { tryNext(); }
            };
            tryNext();
          });
        } catch (addSyncErr) {
          client.destroy();
          return resolve({ status: 'failed', msg: `Invalid DN or entry: ${addSyncErr.message}` });
        }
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
    const [user, domain] = email.split('@');
    const quota = parseInt(s.cpanel_quota) || 1000;
    const params = new URLSearchParams({ email: user, domain, password, quota });
    const baseUrl = s.cpanel_url.replace(/\/$/, '');
    const url = `${baseUrl}/execute/Email/add_pop?${params}`;
    const httpModule = baseUrl.startsWith('https') ? require('https') : require('http');

    return await new Promise((resolve) => {
      const options = { headers: { Authorization: `cpanel ${s.cpanel_user}:${s.cpanel_token}` }, rejectUnauthorized: false };
      httpModule.get(url, options, (res) => {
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

/** Build professional HTML welcome email */
function buildWelcomeHtml(vars) {
  const { firstname, lastname, username, email, password } = vars;
  const fullName = `${firstname || ''} ${lastname || ''}`.trim();
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f0f4f8;font-family:'Segoe UI',Tahoma,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f4f8;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

  <!-- Header with gradient -->
  <tr><td style="background:linear-gradient(135deg,#1e3a5f 0%,#2563eb 50%,#3b82f6 100%);padding:40px 40px 30px;text-align:center;">
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center" style="padding-bottom:16px;">
        <div style="width:70px;height:70px;background:rgba(255,255,255,0.15);border-radius:50%;display:inline-block;line-height:70px;font-size:36px;">🏢</div>
      </td></tr>
      <tr><td align="center">
        <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:700;letter-spacing:-0.5px;">SOBEK</h1>
        <p style="margin:6px 0 0;color:rgba(255,255,255,0.8);font-size:13px;letter-spacing:2px;text-transform:uppercase;">Industrial Solutions</p>
      </td></tr>
    </table>
  </td></tr>

  <!-- Welcome Banner -->
  <tr><td style="padding:32px 40px 0;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#eff6ff,#dbeafe);border-radius:12px;border:1px solid #bfdbfe;">
      <tr><td style="padding:24px 28px;text-align:center;">
        <p style="margin:0 0 6px;font-size:15px;color:#64748b;">مرحباً بك في فريق عمل سوبك</p>
        <h2 style="margin:0;color:#1e3a5f;font-size:24px;font-weight:700;">${fullName} 👋</h2>
      </td></tr>
    </table>
  </td></tr>

  <!-- Message -->
  <tr><td style="padding:24px 40px;">
    <p style="margin:0;color:#475569;font-size:15px;line-height:1.8;text-align:right;">
      يسعدنا انضمامك لفريق العمل! تم إعداد حساباتك بنجاح. ستجد أدناه بيانات الدخول الخاصة بك. يُرجى الاحتفاظ بها في مكان آمن وتغيير كلمة المرور فور تسجيل الدخول لأول مرة.
    </p>
  </td></tr>

  <!-- Credentials Card -->
  <tr><td style="padding:0 40px;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
      <tr><td style="background:#1e3a5f;padding:14px 24px;">
        <p style="margin:0;color:#ffffff;font-size:14px;font-weight:600;">🔐 بيانات الحساب</p>
      </td></tr>
      <tr><td style="padding:20px 24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;width:120px;">
              <span style="color:#94a3b8;font-size:12px;text-transform:uppercase;font-weight:600;">اسم المستخدم</span>
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;text-align:left;">
              <code style="background:#eff6ff;color:#2563eb;padding:4px 12px;border-radius:6px;font-size:14px;font-weight:700;font-family:'Courier New',monospace;">${username || '—'}</code>
            </td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;">
              <span style="color:#94a3b8;font-size:12px;text-transform:uppercase;font-weight:600;">البريد الإلكتروني</span>
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;text-align:left;">
              <code style="background:#f0fdf4;color:#16a34a;padding:4px 12px;border-radius:6px;font-size:14px;font-weight:700;font-family:'Courier New',monospace;">${email || '—'}</code>
            </td>
          </tr>
          <tr>
            <td style="padding:10px 0;">
              <span style="color:#94a3b8;font-size:12px;text-transform:uppercase;font-weight:600;">كلمة المرور</span>
            </td>
            <td style="padding:10px 0;text-align:left;">
              <code style="background:#fef3c7;color:#d97706;padding:4px 12px;border-radius:6px;font-size:14px;font-weight:700;font-family:'Courier New',monospace;">${password || '—'}</code>
            </td>
          </tr>
        </table>
      </td></tr>
    </table>
  </td></tr>

  <!-- Warning -->
  <tr><td style="padding:20px 40px;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border-radius:10px;border:1px solid #fecaca;">
      <tr><td style="padding:16px 20px;">
        <p style="margin:0;color:#dc2626;font-size:13px;line-height:1.7;text-align:right;">
          ⚠️ <strong>تنبيه أمني:</strong> يُرجى تغيير كلمة المرور المؤقتة فوراً عند تسجيل الدخول لأول مرة. لا تشارك بيانات حسابك مع أي شخص.
        </p>
      </td></tr>
    </table>
  </td></tr>

  <!-- Help Section -->
  <tr><td style="padding:10px 40px 30px;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border-radius:10px;border:1px solid #bbf7d0;">
      <tr><td style="padding:16px 20px;">
        <p style="margin:0;color:#15803d;font-size:13px;line-height:1.7;text-align:right;">
          💡 <strong>تحتاج مساعدة؟</strong> تواصل مع فريق IT Support — نحن هنا لمساعدتك في أي وقت.
        </p>
      </td></tr>
    </table>
  </td></tr>

  <!-- Footer -->
  <tr><td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:24px 40px;text-align:center;">
    <p style="margin:0 0 4px;color:#94a3b8;font-size:12px;">هذه رسالة تلقائية من نظام IT Support</p>
    <p style="margin:0;color:#cbd5e1;font-size:11px;">© ${year} Sobek Industrial Solutions — جميع الحقوق محفوظة</p>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

/** Send welcome email */
async function trySendWelcome(s, toEmail, vars) {
  if (s.auto_send_welcome !== 'true') return { status: 'skipped', msg: 'Auto welcome email disabled' };
  if (!process.env.EMAIL_HOST) return { status: 'manual', msg: 'Email not configured in .env' };
  try {
    const authUser = process.env.EMAIL_USER;
    const authPass = process.env.EMAIL_PASSWORD;
    const fromAddr = process.env.WELCOME_EMAIL_FROM || authUser;
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST, port: parseInt(process.env.EMAIL_PORT) || 465,
      secure: true, auth: { user: authUser, pass: authPass }
    });
    const htmlBody = buildWelcomeHtml(vars);
    const textBody = applyVars(s.welcome_email_ar || s.welcome_email_en, vars);
    await transporter.sendMail({
      from: `"IT Support - Sobek" <${fromAddr}>`,
      to: toEmail,
      subject: '🎉 مرحباً بك في فريق سوبك — بيانات حسابك',
      html: htmlBody,
      text: textBody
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
      SELECT r.*,
             COALESCE(r.dept_name, d.name) as dept_name,
             COALESCE(r.job_title, e.job_title) as job_title,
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
    full_name, employee_code, job_title, department_id, phone, extension, hire_date,
    personal_email: personalEmail, work_email: workEmail,
    notes,
    // Account data
    username, password, ad_groups_override,
  } = req.body;

  const steps = [];
  const log = (step_key, label, status, msg) => steps.push({ step_key, label, status, result: msg, executed_at: new Date() });

  try {
    const s = await getSettingsMap();

    // ── 0. Resolve department info early (needed for AD OU) ──
    let deptName = null;
    let deptAdOu = null;
    if (department_id) {
      const deptRow = await pool.query('SELECT name, ad_ou FROM departments WHERE id=$1', [department_id]);
      deptName = deptRow.rows[0]?.name || null;
      deptAdOu = deptRow.rows[0]?.ad_ou || null;
    }

    // ── 1. Create employee in DB ──────────────────────────────
    const nameParts = full_name?.trim().split(' ') || [];
    const firstname = nameParts[0] || '';
    const lastname  = nameParts.slice(1).join(' ') || nameParts[0] || '';

    let employeeId;
    try {
      const empResult = await pool.query(`
        INSERT INTO employees (full_name, employee_code, job_title, department_id, phone, extension, hire_date, email, notes)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id
      `, [full_name, employee_code || null, job_title, department_id || null, phone, extension, hire_date || null, workEmail || null, notes]);
      employeeId = empResult.rows[0].id;
      log('create_employee', 'إنشاء سجل الموظف في قاعدة البيانات', 'completed', `Employee ID: ${employeeId}`);
    } catch (dbErr) {
      if (dbErr.code === '23505' && dbErr.constraint === 'employees_employee_code_key') {
        return res.status(400).json({ error: `كود الموظف "${employee_code}" موجود بالفعل. يرجى استخدام كود مختلف.` });
      }
      throw dbErr;
    }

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

    // Update employee record with the resolved work email
    await pool.query('UPDATE employees SET email = $1 WHERE id = $2', [resolvedEmail, employeeId]);

    // ── 3. Create AD user ─────────────────────────────────────
    // Use dept-specific OU if set, otherwise fall back to global ad_users_ou
    let resolvedOu = deptAdOu || s.ad_users_ou;
    // If dept OU is a plain name (not a full DN), convert to proper OU path
    if (resolvedOu && !resolvedOu.includes('=')) {
      resolvedOu = `OU=${resolvedOu},${s.ad_users_ou || s.ad_base_dn}`;
    }
    // Merge ad_groups_override into settings so tryCreateAdUser uses it
    const adSettings = {
      ...s,
      ad_users_ou: resolvedOu,
      ad_default_groups: ad_groups_override || s.ad_default_groups || '',
    };
    const adResult = await tryCreateAdUser(adSettings, {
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
      // Only add manual groups reminder if AD was not auto-created
      const groups = ad_groups_override || s.ad_default_groups || '';
      if (groups) log('ad_groups', 'إضافة لمجموعات AD', 'manual', `الجروبات: ${groups}`);
    }
    log('access_card', 'استلام بطاقة الدخول وتفعيلها', 'manual', 'يتم يدوياً من قسم الأمن');
    log('device_assign', 'تسليم جهاز للموظف', 'manual', 'من صفحة Device Assignments في السيستم');

    // ── Save request to DB ────────────────────────────────────
    const overallStatus = steps.every(s => s.status === 'completed') ? 'completed'
      : steps.some(s => s.status === 'failed') ? 'partial' : 'partial';

    const reqResult = await pool.query(`
      INSERT INTO onboarding_requests (employee_id, employee_name, dept_name, job_title, status, steps, created_by, completed_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id
    `, [employeeId, full_name, deptName, job_title || null, overallStatus, JSON.stringify(steps), req.user?.id, new Date()]);

    res.json({ request_id: reqResult.rows[0].id, employee_id: employeeId, status: overallStatus, steps });

  } catch (e) {
    logger.error('onboarding execute:', e);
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
