const nodemailer = require('nodemailer');
const pool = require('../config/database');

// Create email transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: parseInt(process.env.EMAIL_PORT) === 465, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
  connectionTimeout: 10000, // 10 seconds
  greetingTimeout: 10000, // 10 seconds
  socketTimeout: 10000, // 10 seconds
});

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Returns the configured admin email: DB setting first, then .env fallback
let _cachedRecipient = null;
let _cacheTime = 0;
const getDefaultRecipient = async () => {
  const now = Date.now();
  if (_cachedRecipient && now - _cacheTime < 60000) return _cachedRecipient; // cache 1 min
  try {
    const res = await pool.query('SELECT email_recipients FROM ad_alert_settings WHERE id=1');
    const db = res.rows[0]?.email_recipients?.trim();
    _cachedRecipient = db || process.env.EMAIL_RECIPIENT || process.env.EMAIL_USER;
    _cacheTime = now;
  } catch {
    _cachedRecipient = process.env.EMAIL_RECIPIENT || process.env.EMAIL_USER;
  }
  return _cachedRecipient;
};

// Send subscription expiration alert
const sendSubscriptionAlert = async (subscription) => {
  try {
    const daysRemaining = Math.ceil(
      (new Date(subscription.end_date) - new Date()) / (1000 * 60 * 60 * 24)
    );

    const mailOptions = {
      from: `"IT System" <${process.env.EMAIL_USER}>`,
      to: await getDefaultRecipient(),
      subject: `⚠️ تنبيه: اشتراك ${subscription.name} ينتهي قريباً`,
      html: `
        <!DOCTYPE html>
        <html dir="rtl" lang="ar">
        <head>
          <meta charset="UTF-8">
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background-color: #f4f4f4;
              padding: 20px;
              direction: rtl;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background-color: white;
              border-radius: 10px;
              overflow: hidden;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            .header {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 30px;
              text-align: center;
            }
            .header h1 {
              margin: 0;
              font-size: 24px;
            }
            .content {
              padding: 30px;
            }
            .alert-box {
              background-color: #fff3cd;
              border-right: 4px solid #ffc107;
              padding: 20px;
              margin: 20px 0;
              border-radius: 5px;
            }
            .info-row {
              display: flex;
              justify-content: space-between;
              padding: 12px 0;
              border-bottom: 1px solid #eee;
            }
            .info-row:last-child {
              border-bottom: none;
            }
            .label {
              font-weight: bold;
              color: #666;
            }
            .value {
              color: #333;
            }
            .footer {
              background-color: #f8f9fa;
              padding: 20px;
              text-align: center;
              color: #666;
              font-size: 14px;
            }
            .days-remaining {
              font-size: 36px;
              font-weight: bold;
              color: #dc3545;
              text-align: center;
              margin: 20px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔔 تنبيه انتهاء اشتراك</h1>
            </div>
            <div class="content">
              <div class="alert-box">
                <p style="margin: 0; font-size: 16px; color: #856404;">
                  ⚠️ يوجد اشتراك يقترب من تاريخ الانتهاء ويحتاج إلى تجديد
                </p>
              </div>
              
              <div class="days-remaining">
                ${daysRemaining} يوم متبقي
              </div>

              <div style="margin-top: 30px;">
                <div class="info-row">
                  <span class="label">اسم الاشتراك:</span>
                  <span class="value">${subscription.name}</span>
                </div>
                <div class="info-row">
                  <span class="label">نوع الاشتراك:</span>
                  <span class="value">${subscription.subscription_type || 'غير محدد'}</span>
                </div>
                <div class="info-row">
                  <span class="label">المزود:</span>
                  <span class="value">${subscription.provider || 'غير محدد'}</span>
                </div>
                <div class="info-row">
                  <span class="label">تاريخ الانتهاء:</span>
                  <span class="value">${new Date(subscription.end_date).toLocaleDateString('ar-EG')}</span>
                </div>
                <div class="info-row">
                  <span class="label">التكلفة:</span>
                  <span class="value">${subscription.cost ? subscription.cost + ' جنيه' : 'غير محدد'}</span>
                </div>
                <div class="info-row">
                  <span class="label">الحالة:</span>
                  <span class="value" style="color: ${subscription.status === 'active' ? '#28a745' : '#dc3545'};">
                    ${subscription.status === 'active' ? '✓ نشط' : '✗ غير نشط'}
                  </span>
                </div>
              </div>

              <div style="margin-top: 30px; padding: 20px; background-color: #e7f3ff; border-radius: 5px; text-align: center;">
                <p style="margin: 0; color: #004085;">
                  💡 يرجى اتخاذ الإجراء المناسب لتجديد هذا الاشتراك قبل انتهاء صلاحيته
                </p>
              </div>
            </div>
            <div class="footer">
              <p>هذه رسالة تلقائية من نظام إدارة تكنولوجيا المعلومات</p>
              <p style="margin: 5px 0;">تم الإرسال في: ${new Date().toLocaleString('ar-EG')}</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent for subscription: ${subscription.name} - Message ID: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('❌ Error sending email:', error.message);
    throw error;
  }
};

// Send AD Computer Error Alert
const sendADComputerErrorAlert = async (error, recipients) => {
  try {
    const toList = (recipients && recipients.trim()) ? recipients : await getDefaultRecipient();

    if (!toList) return null;

    const severityColor = error.severity === 'critical' ? '#dc3545' : error.severity === 'warning' ? '#ffc107' : '#17a2b8';
    const severityIcon  = error.severity === 'critical' ? '🔴' : error.severity === 'warning' ? '🟠' : '🔵';
    const severityText  = error.severity === 'critical' ? 'حرج' : error.severity === 'warning' ? 'تحذير' : 'معلومة';

    const mailOptions = {
      from: `"IT System" <${process.env.EMAIL_USER}>`,
      to: toList,
      subject: `${severityIcon} تنبيه جهاز AD: ${error.computer_name} — ${error.title}`,
      html: `
        <!DOCTYPE html>
        <html dir="rtl" lang="ar">
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: 'Segoe UI', Tahoma, sans-serif; background:#f4f4f4; padding:20px; direction:rtl; }
            .container { max-width:600px; margin:0 auto; background:#fff; border-radius:12px; overflow:hidden; box-shadow:0 2px 12px rgba(0,0,0,.12); }
            .header { background:linear-gradient(135deg,#1e3a5f,#2563eb); color:#fff; padding:28px 30px; }
            .header h1 { margin:0; font-size:20px; }
            .header p  { margin:6px 0 0; opacity:.8; font-size:13px; }
            .badge { display:inline-block; padding:4px 12px; border-radius:20px; font-size:12px; font-weight:bold; background:${severityColor}22; color:${severityColor}; border:1px solid ${severityColor}44; }
            .content { padding:28px 30px; }
            .computer-box { background:#f0f4ff; border-right:4px solid #2563eb; padding:16px 20px; border-radius:8px; margin:18px 0; }
            .computer-name { font-size:22px; font-weight:bold; color:#1e3a5f; }
            .detail-table { width:100%; border-collapse:collapse; margin-top:16px; }
            .detail-table td { padding:10px 12px; border-bottom:1px solid #eee; font-size:14px; }
            .detail-table td:first-child { color:#666; font-weight:600; width:35%; }
            .detail-table td:last-child  { color:#333; }
            .details-box { background:#fff8f0; border:1px solid #ffe0b2; border-radius:8px; padding:14px 16px; margin-top:16px; font-size:13px; color:#5d4037; white-space:pre-wrap; }
            .footer { background:#f8f9fa; padding:18px 30px; text-align:center; color:#888; font-size:12px; border-top:1px solid #eee; }
            .btn { display:inline-block; padding:10px 24px; background:#2563eb; color:#fff; border-radius:8px; text-decoration:none; font-weight:600; margin-top:18px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🖥️ تنبيه خطأ — Active Directory</h1>
              <p>تم اكتشاف مشكلة على أحد أجهزة الشبكة</p>
            </div>
            <div class="content">
              <div style="margin-bottom:12px;">
                <span class="badge">${severityIcon} ${severityText}</span>
              </div>
              <div class="computer-box">
                <div style="font-size:12px;color:#666;margin-bottom:4px;">اسم الجهاز</div>
                <div class="computer-name">🖥️ ${error.computer_name}</div>
              </div>
              <table class="detail-table">
                <tr><td>نوع المشكلة</td><td>${error.error_type}</td></tr>
                <tr><td>العنوان</td><td><strong>${error.title}</strong></td></tr>
                <tr><td>الخطورة</td><td><span style="color:${severityColor};font-weight:bold;">${severityText}</span></td></tr>
                <tr><td>وقت الاكتشاف</td><td>${new Date(error.created_at || Date.now()).toLocaleString('ar-EG')}</td></tr>
              </table>
              ${error.details ? `<div style="margin-top:14px;font-size:13px;font-weight:600;color:#555;">تفاصيل المشكلة:</div><div class="details-box">${error.details}</div>` : ''}
              <div style="margin-top:20px;padding:14px 16px;background:#e7f3ff;border-radius:8px;font-size:13px;color:#004085;text-align:center;">
                💡 يرجى فحص الجهاز واتخاذ الإجراء المناسب في أقرب وقت
              </div>
            </div>
            <div class="footer">
              <p>هذه رسالة تلقائية من نظام إدارة تكنولوجيا المعلومات</p>
              <p style="margin:4px 0">تم الإرسال في: ${new Date().toLocaleString('ar-EG')}</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ AD Error email sent for [${error.computer_name}] — ${info.messageId}`);
    return info;
  } catch (err) {
    console.error('❌ Error sending AD error email:', err.message);
    throw err;
  }
};

// Send server hardware health alert
const sendServerHealthAlert = async (alert, serverName, recipients) => {
  try {
    const to = recipients || await getDefaultRecipient();
    if (!to) throw new Error('No recipient configured');
    const isCritical = alert.severity === 'critical';
    const headerColor = isCritical ? '#dc2626' : '#d97706';
    const icon = isCritical ? '🔴' : '🟠';
    const alertLabels = {
      disk_high: 'مساحة القرص مرتفعة',
      ram_high: 'استخدام الذاكرة مرتفع',
      cpu_high: 'استخدام المعالج مرتفع',
      smart_failed: 'فشل فحص SMART للقرص الصلب',
      disk_smart_warning: 'تحذير SMART للقرص الصلب',
    };
    const alertLabel = alertLabels[alert.alert_type] || alert.alert_type;
    const mailOptions = {
      from: `"IT System" <${process.env.EMAIL_USER}>`,
      to,
      subject: `${icon} تنبيه سيرفر: ${alertLabel} — ${serverName}`,
      html: `
        <!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8">
        <style>
          body{font-family:'Segoe UI',sans-serif;background:#f4f4f4;padding:20px;direction:rtl;}
          .container{max-width:600px;margin:0 auto;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.1);}
          .header{background:${headerColor};color:#fff;padding:30px;text-align:center;}
          .content{padding:30px;}
          .server-box{background:#f0f4ff;border-right:4px solid #2563eb;padding:16px 20px;border-radius:8px;margin:18px 0;}
          .detail-table{width:100%;border-collapse:collapse;margin-top:16px;}
          .detail-table td{padding:10px 12px;border-bottom:1px solid #eee;font-size:14px;}
          .detail-table td:first-child{color:#666;font-weight:600;width:35%;}
          .footer{background:#f8f9fa;padding:18px 30px;text-align:center;color:#888;font-size:12px;border-top:1px solid #eee;}
        </style></head><body>
        <div class="container">
          <div class="header"><h1>${icon} تنبيه أجهزة السيرفر</h1><p>${isCritical ? 'تحذير حرج — يتطلب تدخل فوري' : 'تحذير — يرجى المتابعة'}</p></div>
          <div class="content">
            <div class="server-box">
              <div style="font-size:12px;color:#666;">السيرفر</div>
              <div style="font-size:22px;font-weight:bold;color:#1e3a5f;">🖥️ ${serverName}</div>
            </div>
            <table class="detail-table">
              <tr><td>نوع التنبيه</td><td><strong>${alertLabel}</strong></td></tr>
              <tr><td>الخطورة</td><td style="color:${headerColor};font-weight:bold;">${isCritical ? 'حرج' : 'تحذير'}</td></tr>
              <tr><td>القيمة الحالية</td><td>${alert.metric_value != null ? alert.metric_value + '%' : 'N/A'}</td></tr>
              <tr><td>الحد المسموح</td><td>${alert.threshold != null ? alert.threshold + '%' : 'N/A'}</td></tr>
              <tr><td>الرسالة</td><td>${alert.message}</td></tr>
              <tr><td>وقت الاكتشاف</td><td>${new Date().toLocaleString('ar-EG')}</td></tr>
            </table>
            <div style="margin-top:20px;padding:14px;background:#fef9c3;border-radius:8px;font-size:13px;color:#713f12;text-align:center;">
              💡 يرجى فحص السيرفر واتخاذ الإجراء المناسب في أقرب وقت
            </div>
          </div>
          <div class="footer"><p>رسالة تلقائية من نظام إدارة تكنولوجيا المعلومات</p><p>${new Date().toLocaleString('ar-EG')}</p></div>
        </div></body></html>
      `,
    };
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Server health alert email sent for [${serverName}] ${alert.alert_type} — ${info.messageId}`);
    return info;
  } catch (err) {
    console.error('❌ Server health alert email error:', err.message);
    throw err;
  }
};

// Dedicated transporter for welcome emails (uses WELCOME_EMAIL_FROM if set)
const welcomeTransporter = (process.env.WELCOME_EMAIL_FROM && process.env.WELCOME_EMAIL_PASSWORD)
  ? nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: parseInt(process.env.EMAIL_PORT) === 465,
      auth: {
        user: process.env.WELCOME_EMAIL_FROM,
        pass: process.env.WELCOME_EMAIL_PASSWORD,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
    })
  : transporter;

// Send account credentials email to new users
const sendAccountCredentialsEmail = async ({
  to,
  fullName,
  username,
  email,
  password,
  role,
  portalUrl,
  createdByName,
}) => {
  try {
    if (!to) throw new Error('No recipient email provided');

    const roleMap = {
      super_admin: 'Super Admin',
      admin: 'Admin',
      support: 'Support',
      user: 'User',
    };
    const roleLabel = roleMap[role] || role || 'User';

    const safeFullName = escapeHtml(fullName || 'User');
    const safeUsername = escapeHtml(username || email || '');
    const safeEmail = escapeHtml(email || to);
    const safePassword = escapeHtml(password || '');
    const safePortalUrl = escapeHtml(portalUrl || '#');
    const safeCreatedBy = escapeHtml(createdByName || 'IT Management');

    const senderAddress = process.env.WELCOME_EMAIL_FROM || process.env.EMAIL_USER;

    const mailOptions = {
      from: `"IT Management" <${senderAddress}>`,
      to,
      subject: `مرحباً بك في نظام إدارة تكنولوجيا المعلومات | Welcome to IT Management`,
      html: `
        <!DOCTYPE html>
        <html lang="ar">
        <head>
          <meta charset="UTF-8" />
          <style>
            body { margin:0; padding:24px; background:#f3f6fb; font-family:'Segoe UI',Tahoma,Arial,sans-serif; color:#1f2937; }
            .card { max-width:640px; margin:0 auto; background:#fff; border-radius:16px; overflow:hidden; box-shadow:0 8px 30px rgba(15,23,42,.12); }
            .header { background:linear-gradient(135deg,#0f4c81,#1d7bc1); color:#fff; padding:30px; text-align:center; }
            .header h1 { margin:0 0 6px; font-size:26px; letter-spacing:.5px; }
            .header p  { margin:0; opacity:.85; font-size:14px; }
            .content { padding:28px 30px; }
            .greeting-ar { font-size:22px; font-weight:700; color:#0f172a; text-align:right; direction:rtl; margin-bottom:4px; }
            .greeting-en { font-size:14px; color:#475569; margin-bottom:20px; }
            .grid { border:1px solid #e5e7eb; border-radius:12px; overflow:hidden; margin-bottom:18px; }
            .row { display:flex; border-bottom:1px solid #e5e7eb; }
            .row:last-child { border-bottom:none; }
            .lbl { width:38%; background:#f8fafc; padding:12px 14px; font-weight:600; color:#334155; font-size:13px; }
            .val { width:62%; padding:12px 14px; font-size:13px; color:#0f172a; word-break:break-word; }
            .pwd { font-weight:700; color:#b91c1c; font-size:15px; letter-spacing:1px; background:#fef2f2; padding:2px 6px; border-radius:6px; }
            .badge { display:inline-block; padding:3px 10px; border-radius:999px; background:#e0f2fe; color:#075985; font-weight:600; font-size:12px; }
            .btn { display:inline-block; padding:12px 28px; background:#0f4c81; color:#fff !important; text-decoration:none; border-radius:10px; font-weight:700; font-size:14px; margin-top:10px; }
            .warning-ar { direction:rtl; text-align:right; margin:16px 0 6px; font-size:14px; font-weight:700; color:#92400e; }
            .warning-en { font-size:12px; color:#92400e; margin-bottom:0; }
            .note { background:#fffbeb; border:1px solid #fde68a; border-radius:10px; padding:14px 16px; margin-top:16px; }
            .footer { background:#f8fafc; padding:16px 30px; font-size:11px; color:#64748b; border-top:1px solid #e5e7eb; text-align:center; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <h1>🖥️ IT Management</h1>
              <p>نظام إدارة تكنولوجيا المعلومات — شركة سوبيك</p>
            </div>
            <div class="content">
              <p class="greeting-ar">أهلاً وسهلاً، ${safeFullName}!</p>
              <p class="greeting-en">Your system account has been created by ${safeCreatedBy}.</p>

              <div class="grid">
                <div class="row"><div class="lbl">الاسم الكامل / Full Name</div><div class="val">${safeFullName}</div></div>
                <div class="row"><div class="lbl">البريد الإلكتروني / Email</div><div class="val">${safeEmail}</div></div>
                <div class="row"><div class="lbl">اسم المستخدم / Username</div><div class="val">${safeUsername}</div></div>
                <div class="row"><div class="lbl">كلمة المرور / Password</div><div class="val"><span class="pwd">${safePassword}</span></div></div>
                <div class="row"><div class="lbl">الصلاحية / Role</div><div class="val"><span class="badge">${escapeHtml(roleLabel)}</span></div></div>
              </div>

              <div style="text-align:center;">
                <a class="btn" href="${safePortalUrl}">🔐 تسجيل الدخول للنظام</a>
              </div>

              <div class="note">
                <p class="warning-ar">⚠️ تنبيه أمني هام — يُرجى الاحتفاظ بهذه المعلومات سرية تماماً</p>
                <p class="warning-en">⚠️ Security Notice: Keep your credentials strictly confidential. Do not share them with anyone. You will be required to change your password on first login.</p>
              </div>
            </div>
            <div class="footer">
              رسالة تلقائية من نظام إدارة تكنولوجيا المعلومات — ${new Date().toLocaleString('ar-EG')}<br/>
              Automated message from IT Management System
            </div>
          </div>
        </body>
        </html>
      `,
    };

    const info = await welcomeTransporter.sendMail(mailOptions);
    console.log(`✅ Account credentials email sent to ${to} — ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('❌ Error sending account credentials email:', error.message);
    throw error;
  }
};

// Test email connection
const testConnection = async () => {
  try {
    await transporter.verify();
    console.log('✅ Email server is ready to send messages');
    return true;
  } catch (error) {
    console.error('❌ Email server connection failed:', error.message);
    return false;
  }
};

const sendLoginNotificationEmail = async ({ fullName, email, ip, loginAt }) => {
  if (!email) return;

  const formattedTime = new Date(loginAt).toLocaleString('ar-EG', {
    timeZone: 'Africa/Cairo',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const safeIp = escapeHtml(ip);
  const safeName = escapeHtml(fullName);

  const mailOptions = {
    from: `"IT System — الأمان" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `🔐 تنبيه أمني: تسجيل دخول جديد إلى حسابك`,
    html: `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f0f4f8; margin: 0; padding: 20px; direction: rtl; }
          .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
          .header { background: linear-gradient(135deg, #1e3a5f 0%, #2d6a4f 100%); padding: 32px 24px; text-align: center; }
          .header-icon { font-size: 40px; margin-bottom: 10px; }
          .header h1 { color: #ffffff; margin: 0; font-size: 20px; font-weight: 600; }
          .header p { color: #a8d5c2; margin: 6px 0 0; font-size: 14px; }
          .body { padding: 28px 28px 20px; }
          .greeting { font-size: 15px; color: #374151; margin-bottom: 20px; }
          .info-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; margin-bottom: 20px; }
          .info-row { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid #e9edf2; }
          .info-row:last-child { border-bottom: none; padding-bottom: 0; }
          .info-icon { font-size: 18px; width: 28px; text-align: center; flex-shrink: 0; }
          .info-label { font-size: 12px; color: #6b7280; margin-bottom: 2px; }
          .info-value { font-size: 14px; color: #111827; font-weight: 600; }
          .alert-box { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px; padding: 14px 16px; margin-bottom: 20px; font-size: 13px; color: #92400e; }
          .alert-box strong { display: block; margin-bottom: 4px; }
          .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 24px; text-align: center; font-size: 12px; color: #9ca3af; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="header-icon">🔐</div>
            <h1>تنبيه أمني — تسجيل دخول جديد</h1>
            <p>IT Management System</p>
          </div>
          <div class="body">
            <p class="greeting">مرحباً <strong>${safeName}</strong>،<br>تم تسجيل الدخول إلى حسابك في نظام إدارة IT بالتفاصيل التالية:</p>
            <div class="info-card">
              <div class="info-row">
                <span class="info-icon">🕐</span>
                <div>
                  <div class="info-label">وقت تسجيل الدخول</div>
                  <div class="info-value">${formattedTime}</div>
                </div>
              </div>
              <div class="info-row">
                <span class="info-icon">🌐</span>
                <div>
                  <div class="info-label">عنوان IP</div>
                  <div class="info-value" style="font-family: monospace; letter-spacing: 0.05em;">${safeIp}</div>
                </div>
              </div>
              <div class="info-row">
                <span class="info-icon">👤</span>
                <div>
                  <div class="info-label">الحساب</div>
                  <div class="info-value">${escapeHtml(email)}</div>
                </div>
              </div>
            </div>
            <div class="alert-box">
              <strong>⚠️ لم تكن أنت؟</strong>
              إذا لم تكن أنت من سجّل الدخول، تواصل مع مدير النظام فوراً لتغيير كلمة المرور وتأمين حسابك.
            </div>
          </div>
          <div class="footer">
            هذا البريد أُرسل تلقائياً من نظام IT — لا تردّ عليه
          </div>
        </div>
      </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (err) {
    // لا نوقف تسجيل الدخول لو فشل الإيميل
    const logger = require('../utils/logger');
    logger.error('sendLoginNotificationEmail failed:', err.message);
  }
};

// Send switch alert email (offline/online/port_down/port_up)
const sendSwitchAlertEmail = async (alert) => {
  try {
    const to = await getDefaultRecipient();
    if (!to) return;

    const icons = { switch_offline: '🔴', switch_online: '🟢', port_down: '🟠', port_up: '🔵' };
    const labels = { switch_offline: 'سويتش غير متاح', switch_online: 'سويتش عاد للاتصال', port_down: 'بورت انقطع', port_up: 'بورت عاد للعمل' };
    const isCritical = ['switch_offline', 'port_down'].includes(alert.alertType);
    const icon = icons[alert.alertType] || '⚠️';
    const label = labels[alert.alertType] || alert.alertType;
    const headerColor = isCritical ? '#dc2626' : '#16a34a';
    const time = new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });

    const mailOptions = {
      from: `"IT System — Switches" <${process.env.EMAIL_USER}>`,
      to,
      subject: `${icon} تنبيه سويتش: ${label} — ${escapeHtml(alert.switchName)}`,
      html: `
        <!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8">
        <style>
          body{font-family:'Segoe UI',sans-serif;background:#f4f4f4;padding:20px;direction:rtl;}
          .container{max-width:600px;margin:0 auto;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.1);}
          .header{background:${headerColor};color:#fff;padding:28px;text-align:center;}
          .content{padding:28px;}
          .info-box{background:#f0f4ff;border-right:4px solid ${headerColor};padding:16px 20px;border-radius:8px;margin:18px 0;}
          .detail-table{width:100%;border-collapse:collapse;margin-top:14px;}
          .detail-table td{padding:10px 12px;border-bottom:1px solid #eee;font-size:14px;}
          .detail-table td:first-child{color:#666;font-weight:600;width:35%;}
          .footer{background:#f8f9fa;padding:16px;text-align:center;color:#888;font-size:12px;border-top:1px solid #eee;}
        </style></head><body>
        <div class="container">
          <div class="header">
            <h1 style="margin:0;font-size:20px;">${icon} تنبيه سويتشات الشبكة</h1>
            <p style="margin:6px 0 0;opacity:.85;font-size:14px;">${isCritical ? 'تنبيه حرج — يتطلب انتباه فوري' : 'إشعار — حالة طبيعية'}</p>
          </div>
          <div class="content">
            <div class="info-box">
              <div style="font-size:12px;color:#666;">السويتش</div>
              <div style="font-size:20px;font-weight:bold;color:#1e3a5f;">🖧 ${escapeHtml(alert.switchName)}</div>
              <div style="font-size:13px;color:#475569;margin-top:4px;">${escapeHtml(alert.switchIp)}</div>
            </div>
            <table class="detail-table">
              <tr><td>نوع التنبيه</td><td><strong>${escapeHtml(label)}</strong></td></tr>
              ${alert.portName ? `<tr><td>البورت</td><td>${escapeHtml(alert.portName)}</td></tr>` : ''}
              <tr><td>الرسالة</td><td>${escapeHtml(alert.message)}</td></tr>
              <tr><td>وقت الاكتشاف</td><td>${time}</td></tr>
            </table>
            ${alert.devices && alert.devices.length > 0 ? `
            <div style="margin-top:20px;">
              <h3 style="margin:0 0 10px;font-size:15px;color:#1e3a5f;">📟 الأجهزة المتصلة على هذا البورت:</h3>
              <table style="width:100%;border-collapse:collapse;font-size:13px;">
                <tr style="background:#e2e8f0;">
                  <th style="padding:8px 10px;text-align:right;border:1px solid #cbd5e1;">MAC</th>
                  <th style="padding:8px 10px;text-align:right;border:1px solid #cbd5e1;">IP</th>
                  <th style="padding:8px 10px;text-align:right;border:1px solid #cbd5e1;">الاسم</th>
                  <th style="padding:8px 10px;text-align:right;border:1px solid #cbd5e1;">المستخدم</th>
                  <th style="padding:8px 10px;text-align:right;border:1px solid #cbd5e1;">القسم</th>
                </tr>
                ${alert.devices.map(d => `
                <tr>
                  <td style="padding:7px 10px;border:1px solid #e2e8f0;font-family:monospace;font-size:12px;">${escapeHtml(d.mac || '—')}</td>
                  <td style="padding:7px 10px;border:1px solid #e2e8f0;">${escapeHtml(d.ip || '—')}</td>
                  <td style="padding:7px 10px;border:1px solid #e2e8f0;">${escapeHtml(d.hostname || '—')}</td>
                  <td style="padding:7px 10px;border:1px solid #e2e8f0;">${escapeHtml(d.employee || d.assignedTo || '—')}</td>
                  <td style="padding:7px 10px;border:1px solid #e2e8f0;">${escapeHtml(d.department || '—')}</td>
                </tr>`).join('')}
              </table>
            </div>` : ''}
          </div>
          <div class="footer"><p>رسالة تلقائية من نظام إدارة تكنولوجيا المعلومات</p></div>
        </div></body></html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Switch alert email sent: ${alert.alertType} — ${alert.switchName} — ${info.messageId}`);
    return info;
  } catch (err) {
    console.error('❌ Switch alert email error:', err.message);
  }
};

// Send daily switch summary report email
const sendSwitchDailyReportEmail = async (stats) => {
  try {
    const to = await getDefaultRecipient();
    if (!to) return;
    const time = new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
    const allGood = stats.offline === 0 && stats.unresolvedAlerts === 0;
    const headerColor = allGood ? '#16a34a' : '#d97706';
    const headerIcon = allGood ? '✅' : '⚠️';

    const mailOptions = {
      from: `"IT System — Switches" <${process.env.EMAIL_USER}>`,
      to,
      subject: `📊 التقرير اليومي للسويتشات — ${allGood ? 'كل شيء طبيعي' : 'يوجد مشاكل تحتاج متابعة'}`,
      html: `
        <!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8">
        <style>
          body{font-family:'Segoe UI',sans-serif;background:#f4f4f4;padding:20px;direction:rtl;}
          .container{max-width:600px;margin:0 auto;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.1);}
          .header{background:${headerColor};color:#fff;padding:28px;text-align:center;}
          .content{padding:28px;}
          .stat-grid{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0;}
          .stat-card{flex:1;min-width:120px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:10px;padding:14px;text-align:center;}
          .stat-num{font-size:28px;font-weight:bold;color:#1e3a5f;}
          .stat-lbl{font-size:12px;color:#64748b;margin-top:4px;}
          .footer{background:#f8f9fa;padding:16px;text-align:center;color:#888;font-size:12px;border-top:1px solid #eee;}
        </style></head><body>
        <div class="container">
          <div class="header">
            <h1 style="margin:0;font-size:20px;">${headerIcon} التقرير اليومي — سويتشات الشبكة</h1>
            <p style="margin:6px 0 0;opacity:.85;font-size:14px;">${time}</p>
          </div>
          <div class="content">
            <div class="stat-grid">
              <div class="stat-card"><div class="stat-num" style="color:#16a34a;">✅ ${stats.online}</div><div class="stat-lbl">متصل</div></div>
              <div class="stat-card"><div class="stat-num" style="color:#dc2626;">❌ ${stats.offline}</div><div class="stat-lbl">غير متصل</div></div>
              <div class="stat-card"><div class="stat-num" style="color:#64748b;">❓ ${stats.unknown}</div><div class="stat-lbl">غير معروف</div></div>
            </div>
            <div class="stat-grid">
              <div class="stat-card"><div class="stat-num">🔌 ${stats.activePorts}</div><div class="stat-lbl">بورت نشط من ${stats.totalPorts}</div></div>
              <div class="stat-card"><div class="stat-num" style="color:#d97706;">⚠️ ${stats.unresolvedAlerts}</div><div class="stat-lbl">تنبيهات غير محلولة</div></div>
              <div class="stat-card"><div class="stat-num">🔔 ${stats.alertsToday}</div><div class="stat-lbl">تنبيهات اليوم</div></div>
            </div>
          </div>
          <div class="footer"><p>رسالة تلقائية من نظام إدارة تكنولوجيا المعلومات</p></div>
        </div></body></html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Switch daily report email sent — ${info.messageId}`);
    return info;
  } catch (err) {
    console.error('❌ Switch daily report email error:', err.message);
  }
};

module.exports = {
  sendSubscriptionAlert,
  sendADComputerErrorAlert,
  sendServerHealthAlert,
  sendAccountCredentialsEmail,
  sendLoginNotificationEmail,
  sendSwitchAlertEmail,
  sendSwitchDailyReportEmail,
  testConnection,
};
