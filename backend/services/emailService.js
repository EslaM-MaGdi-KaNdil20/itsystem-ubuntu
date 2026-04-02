const nodemailer = require('nodemailer');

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

// Send subscription expiration alert
const sendSubscriptionAlert = async (subscription) => {
  try {
    const daysRemaining = Math.ceil(
      (new Date(subscription.end_date) - new Date()) / (1000 * 60 * 60 * 24)
    );

    const mailOptions = {
      from: `"IT System" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_RECIPIENT || process.env.EMAIL_USER,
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
    const toList = recipients && recipients.trim()
      ? recipients
      : process.env.EMAIL_RECIPIENT || process.env.EMAIL_USER;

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
    const to = recipients || process.env.EMAIL_RECIPIENT || process.env.EMAIL_USER;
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

module.exports = {
  sendSubscriptionAlert,
  sendADComputerErrorAlert,
  sendServerHealthAlert,
  sendAccountCredentialsEmail,
  testConnection,
};
