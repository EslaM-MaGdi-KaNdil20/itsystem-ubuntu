/**
 * Telegram Bot — simple HTTP-based messaging (no library dependency)
 * Uses the Bot API via native https module
 */
const https = require('https');
const logger = require('./logger');

/**
 * Send a message via Telegram Bot API
 * @param {string} botToken  - Telegram bot token from @BotFather
 * @param {string} chatId    - Chat/group ID to send to
 * @param {string} text      - Message text (supports Markdown)
 * @param {string} parseMode - 'Markdown' or 'HTML' (default: 'Markdown')
 */
function sendTelegramMessage(botToken, chatId, text, parseMode = 'Markdown') {
  return new Promise((resolve, reject) => {
    if (!botToken || !chatId) {
      return reject(new Error('Telegram bot token or chat ID not configured'));
    }

    const payload = JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: parseMode,
      disable_web_page_preview: true,
    });

    const options = {
      hostname: 'api.telegram.org',
      port: 443,
      path: `/bot${botToken}/sendMessage`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
      timeout: 10000,
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.ok) {
            resolve(json.result);
          } else {
            reject(new Error(`Telegram API error: ${json.description}`));
          }
        } catch {
          reject(new Error(`Invalid Telegram response: ${data.substring(0, 200)}`));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Telegram request timeout')); });
    req.write(payload);
    req.end();
  });
}

/**
 * Send a switch alert to Telegram
 */
async function sendSwitchTelegramAlert(botToken, chatId, alert) {
  const icons = {
    switch_offline: '🔴',
    switch_online:  '🟢',
    port_down:      '🟠',
    port_up:        '🔵',
  };
  const icon = icons[alert.alertType] || '⚠️';
  const time = new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });

  const deviceLines = [];
  if (alert.devices && alert.devices.length > 0 && alert.alertType === 'port_down') {
    deviceLines.push('', '📟 *الأجهزة المتصلة:*');
    for (const d of alert.devices) {
      const parts = [`MAC: \`${d.mac || '—'}\``];
      if (d.ip) parts.push(`IP: ${d.ip}`);
      if (d.hostname) parts.push(`الاسم: ${d.hostname}`);
      if (d.employee || d.assignedTo) parts.push(`المستخدم: ${d.employee || d.assignedTo}`);
      if (d.department) parts.push(`القسم: ${d.department}`);
      deviceLines.push(`  • ${parts.join(' | ')}`);
    }
  }

  const text = [
    `${icon} *تنبيه سويتش*`,
    ``,
    `*النوع:* ${alert.alertType.replace(/_/g, ' ')}`,
    `*السويتش:* ${alert.switchName} (${alert.switchIp})`,
    alert.portName ? `*البورت:* ${alert.portName}` : null,
    `*الرسالة:* ${alert.message}`,
    `*الوقت:* ${time}`,
    ...deviceLines,
  ].filter(Boolean).join('\n');

  try {
    await sendTelegramMessage(botToken, chatId, text);
    logger.debug(`[Telegram] Switch alert sent: ${alert.alertType} — ${alert.switchName}`);
  } catch (err) {
    logger.error(`[Telegram] Failed to send switch alert: ${err.message}`);
  }
}

/**
 * Send daily summary report to Telegram
 */
async function sendSwitchDailyTelegram(botToken, chatId, stats) {
  const time = new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
  const text = [
    `📊 *التقرير اليومي للسويتشات*`,
    ``,
    `✅ متصل: ${stats.online} | ❌ غير متصل: ${stats.offline} | ❓ غير معروف: ${stats.unknown}`,
    `🔌 إجمالي البورتات: ${stats.totalPorts} | نشط: ${stats.activePorts}`,
    `⚠️ تنبيهات غير محلولة: ${stats.unresolvedAlerts}`,
    stats.alertsToday > 0 ? `🔔 تنبيهات اليوم: ${stats.alertsToday}` : `🟢 لا توجد تنبيهات جديدة اليوم`,
    ``,
    `🕐 ${time}`,
  ].join('\n');

  try {
    await sendTelegramMessage(botToken, chatId, text);
    logger.info('[Telegram] Daily switch report sent');
  } catch (err) {
    logger.error(`[Telegram] Failed to send daily report: ${err.message}`);
  }
}

module.exports = { sendTelegramMessage, sendSwitchTelegramAlert, sendSwitchDailyTelegram };
