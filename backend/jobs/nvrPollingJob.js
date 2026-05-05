const pool = require('../config/database');
const NVRService = require('../services/nvrService');
const { decrypt } = require('../utils/encryption');

const POLL_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

let pollingTimer = null;

const sendNVRAlertEmail = async (nvr, alertType, message) => {
  try {
    const to = process.env.EMAIL_RECIPIENT || process.env.EMAIL_USER;
    if (!to) return;

    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: parseInt(process.env.EMAIL_PORT) === 465,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
    });

    const icons = {
      camera_offline: '📷❌',
      camera_online: '📷✅',
      hdd_error: '💾🔴',
      hdd_full: '💾🟠',
      nvr_offline: '🔴',
    };
    const icon = icons[alertType] || '⚠️';
    const time = new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
    const isCritical = ['camera_offline', 'hdd_error', 'nvr_offline'].includes(alertType);
    const headerBg = isCritical ? '#dc2626' : '#d97706';

    await transporter.sendMail({
      from: `"IT System — NVR" <${process.env.EMAIL_USER}>`,
      to,
      subject: `${icon} تنبيه NVR: ${nvr.name} — ${message}`,
      html: `
        <!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8">
        <style>
          body{font-family:'Segoe UI',sans-serif;background:#f4f4f4;padding:20px;direction:rtl;}
          .wrap{max-width:580px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.1);}
          .header{background:${headerBg};color:#fff;padding:28px;text-align:center;}
          .content{padding:28px;}
          .info-box{background:#f0f4ff;border-right:4px solid ${headerBg};padding:16px 20px;border-radius:8px;margin:18px 0;}
          .footer{background:#f8f9fa;padding:16px;text-align:center;color:#888;font-size:12px;}
        </style></head><body>
        <div class="wrap">
          <div class="header">
            <h1 style="margin:0;font-size:22px;">${icon} تنبيه نظام كاميرات</h1>
            <p style="margin:6px 0 0;opacity:.85;font-size:14px;">${isCritical ? 'يتطلب تدخل فوري' : 'إشعار تلقائي'}</p>
          </div>
          <div class="content">
            <div class="info-box">
              <div style="font-size:12px;color:#666;margin-bottom:4px;">الجهاز</div>
              <div style="font-size:22px;font-weight:bold;color:#1e3a5f;">📹 ${nvr.name}</div>
              <div style="font-size:13px;color:#555;margin-top:4px;">IP: ${nvr.ip}:${nvr.port}</div>
            </div>
            <table style="width:100%;border-collapse:collapse;margin-top:14px;">
              <tr style="border-bottom:1px solid #eee;">
                <td style="padding:10px 12px;font-weight:600;color:#666;width:35%;">نوع التنبيه</td>
                <td style="padding:10px 12px;">${alertType}</td>
              </tr>
              <tr style="border-bottom:1px solid #eee;">
                <td style="padding:10px 12px;font-weight:600;color:#666;">التفاصيل</td>
                <td style="padding:10px 12px;">${message}</td>
              </tr>
              <tr>
                <td style="padding:10px 12px;font-weight:600;color:#666;">الوقت</td>
                <td style="padding:10px 12px;">${time}</td>
              </tr>
            </table>
            <div style="margin-top:20px;padding:14px;background:#fef9c3;border-radius:8px;font-size:13px;color:#713f12;text-align:center;">
              💡 يرجى فحص الكاميرات والـ NVR واتخاذ الإجراء المناسب
            </div>
          </div>
          <div class="footer"><p>رسالة تلقائية من نظام إدارة تكنولوجيا المعلومات</p></div>
        </div></body></html>
      `,
    });
  } catch (e) {
    console.error('NVR email error:', e.message);
  }
};

const insertAlert = async (nvrId, type, resourceId, resourceName, message, severity = 'warning') => {
  // avoid duplicate unresolved alerts of same type+resource
  const existing = await pool.query(
    `SELECT id FROM nvr_alerts WHERE nvr_id=$1 AND type=$2 AND resource_id=$3 AND resolved=false`,
    [nvrId, type, resourceId || '']
  );
  if (existing.rows.length) return false;

  await pool.query(
    `INSERT INTO nvr_alerts (nvr_id, type, resource_id, resource_name, message, severity)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [nvrId, type, resourceId || '', resourceName || '', message, severity]
  );
  // In-system notification
  await pool.query(
    `INSERT INTO notifications (type, title, message, link) VALUES ($1,$2,$3,$4)`,
    ['nvr_alert', `تنبيه NVR: ${type}`, message, '/camera-monitoring']
  );
  return true;
};

const resolveAlerts = async (nvrId, type, resourceId) => {
  await pool.query(
    `UPDATE nvr_alerts SET resolved=true, resolved_at=NOW()
     WHERE nvr_id=$1 AND type=$2 AND resource_id=$3 AND resolved=false`,
    [nvrId, type, resourceId || '']
  );
};

const pollNVR = async (nvr) => {
  const svc = new NVRService({
    ip: nvr.ip,
    port: nvr.port,
    username: nvr.username,
    password: decrypt(nvr.password),
  });

  let nvrOnline = false;

  // ── connectivity ─────────────────────────────────────────────────────────
  try {
    nvrOnline = await svc.ping();
    await pool.query(
      `UPDATE nvr_devices SET status=$1, last_poll=NOW() WHERE id=$2`,
      [nvrOnline ? 'online' : 'offline', nvr.id]
    );

    if (!nvrOnline) {
      const isNew = await insertAlert(nvr.id, 'nvr_offline', 'nvr', nvr.name, `NVR "${nvr.name}" غير متاح على ${nvr.ip}:${nvr.port}`, 'critical');
      if (isNew) await sendNVRAlertEmail(nvr, 'nvr_offline', `NVR غير متاح على ${nvr.ip}`);
      return;
    }

    // NVR back online — resolve offline alert
    await resolveAlerts(nvr.id, 'nvr_offline', 'nvr');
  } catch (e) {
    console.error(`NVR poll error [${nvr.name}]:`, e.message);
    return;
  }

  // ── channels ─────────────────────────────────────────────────────────────
  try {
    const channels = await svc.getChannels();
    let channelNames = {};
    try { channelNames = await svc.getChannelNames(); } catch {}

    for (const ch of channels) {
      const chName = channelNames[ch.channel_id]?.name || `Camera ${ch.channel_id}`;

      // Get previous status from DB
      const prev = await pool.query(
        'SELECT is_online FROM nvr_channels WHERE nvr_id=$1 AND channel_id=$2',
        [nvr.id, ch.channel_id]
      );

      // Upsert
      await pool.query(
        `INSERT INTO nvr_channels (nvr_id, channel_id, name, status, ip_address, is_online, last_seen, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6, CASE WHEN $6 THEN NOW() ELSE NULL END, NOW())
         ON CONFLICT (nvr_id, channel_id) DO UPDATE SET
           name=$3, status=$4, ip_address=$5, is_online=$6,
           last_seen=CASE WHEN $6 THEN NOW() ELSE nvr_channels.last_seen END,
           updated_at=NOW()`,
        [nvr.id, ch.channel_id, chName, ch.status, ch.ip_address, ch.is_online]
      );

      const wasOnline = prev.rows[0]?.is_online;

      if (!ch.is_online && wasOnline !== false) {
        // Camera went offline
        const isNew = await insertAlert(
          nvr.id, 'camera_offline', ch.channel_id, chName,
          `الكاميرا "${chName}" (Channel ${ch.channel_id}) على NVR "${nvr.name}" غير متاحة`,
          'critical'
        );
        if (isNew) await sendNVRAlertEmail(nvr, 'camera_offline', `الكاميرا "${chName}" غير متاحة`);
      } else if (ch.is_online && wasOnline === false) {
        // Camera came back online
        await resolveAlerts(nvr.id, 'camera_offline', ch.channel_id);
        await pool.query(
          `INSERT INTO notifications (type, title, message, link) VALUES ($1,$2,$3,$4)`,
          ['nvr_alert', `الكاميرا عادت للعمل`, `الكاميرا "${chName}" على NVR "${nvr.name}" عادت للعمل`, '/camera-monitoring']
        );
      }
    }
  } catch (e) {
    console.error(`NVR channels error [${nvr.name}]:`, e.message);
  }

  // ── HDD ──────────────────────────────────────────────────────────────────
  try {
    const hdds = await svc.getHDDStatus();

    for (const hdd of hdds) {
      const prev = await pool.query(
        'SELECT status, is_healthy FROM nvr_hdd_status WHERE nvr_id=$1 AND hdd_id=$2',
        [nvr.id, hdd.hdd_id]
      );

      // Upsert
      await pool.query(
        `INSERT INTO nvr_hdd_status (nvr_id, hdd_id, name, status, capacity_gb, free_space_gb, type, is_healthy, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW())
         ON CONFLICT (nvr_id, hdd_id) DO UPDATE SET
           name=$3, status=$4, capacity_gb=$5, free_space_gb=$6, type=$7, is_healthy=$8, updated_at=NOW()`,
        [nvr.id, hdd.hdd_id, hdd.name, hdd.status, hdd.capacity_gb, hdd.free_space_gb, hdd.type, hdd.is_healthy]
      );

      const wasHealthy = prev.rows[0]?.is_healthy;

      if (!hdd.is_healthy && wasHealthy !== false) {
        const alertType = hdd.status?.toLowerCase() === 'full' ? 'hdd_full' : 'hdd_error';
        const msg = alertType === 'hdd_full'
          ? `هارد ديسك "${hdd.name}" على NVR "${nvr.name}" ممتلئ`
          : `هارد ديسك "${hdd.name}" على NVR "${nvr.name}" به مشكلة (${hdd.status})`;
        const isNew = await insertAlert(nvr.id, alertType, hdd.hdd_id, hdd.name, msg, 'critical');
        if (isNew) await sendNVRAlertEmail(nvr, alertType, msg);
      } else if (hdd.is_healthy && wasHealthy === false) {
        await resolveAlerts(nvr.id, 'hdd_error', hdd.hdd_id);
        await resolveAlerts(nvr.id, 'hdd_full', hdd.hdd_id);
      }
    }
  } catch (e) {
    console.error(`NVR HDD error [${nvr.name}]:`, e.message);
  }
};

const pollAll = async () => {
  try {
    const { rows } = await pool.query('SELECT * FROM nvr_devices WHERE enabled=true');
    for (const nvr of rows) {
      await pollNVR(nvr);
    }
  } catch (e) {
    console.error('NVR polling error:', e.message);
  }
};

const startNVRPolling = () => {
  // immediate first run
  pollAll().catch(() => {});
  pollingTimer = setInterval(pollAll, POLL_INTERVAL_MS);
  console.log('📹 NVR/Camera monitoring started (every 5 min)');
  return pollingTimer;
};

const stopNVRPolling = () => {
  if (pollingTimer) { clearInterval(pollingTimer); pollingTimer = null; }
};

module.exports = { startNVRPolling, stopNVRPolling, pollAll };
