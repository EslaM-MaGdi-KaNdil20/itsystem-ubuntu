/**
 * Printer Polling Service
 * - Polls every printer with SNMP enabled every 2 minutes
 * - Saves snapshots to history every 15 minutes
 * - Fetches IPP print jobs every 5 minutes
 * - Generates in-app notifications for critical events
 */
const pool = require('../config/database');
const { pollPrinter } = require('../utils/snmpClient');
const { fetchPrintJobs } = require('../utils/ippClient');
const logger = require('../utils/logger');

// ── Email alert helper ─────────────────────────────────────────────────────
const emailAlertedPrinters = new Set(); // separate set for email dedupe

async function isPrinterEmailEnabled() {
  try {
    const r = await pool.query('SELECT printer_alerts_email FROM ad_alert_settings WHERE id=1');
    if (r.rows.length === 0) return true;
    return r.rows[0].printer_alerts_email !== false;
  } catch { return true; }
}

async function sendPrinterAlertEmail(subject, htmlBody) {
  try {
    if (!(await isPrinterEmailEnabled())) return;
    const { getDefaultRecipient } = require('./emailService');
    const to = await getDefaultRecipient();
    if (!to || !process.env.EMAIL_USER) return;
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: parseInt(process.env.EMAIL_PORT) === 465,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
      connectionTimeout: 10000,
    });
    await transporter.sendMail({
      from: `"IT System - Printer Monitor" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html: htmlBody,
    });
  } catch (e) {
    logger.warn('[PrinterEmail] Failed to send alert email:', e.message);
  }
}

function printerAlertHtml(icon, title, body, color = '#ef4444') {
  return `<!DOCTYPE html><html><body style="background:#0f172a;font-family:'Segoe UI',sans-serif;margin:0;padding:24px">
  <div style="max-width:560px;margin:0 auto;background:#1e293b;border-radius:16px;overflow:hidden;border:1px solid #334155">
    <div style="background:${color};padding:20px 24px;display:flex;align-items:center;gap:12px">
      <span style="font-size:28px">${icon}</span>
      <div><h2 style="margin:0;color:#fff;font-size:16px;font-weight:700">${title}</h2>
      <p style="margin:2px 0 0;color:rgba(255,255,255,0.75);font-size:12px">${new Date().toLocaleString('en-GB')}</p></div>
    </div>
    <div style="padding:20px 24px;color:#e2e8f0;font-size:14px;line-height:1.6">${body}</div>
    <div style="padding:12px 24px;background:#0f172a;text-align:center;color:#475569;font-size:11px">IT Management System — Printer Monitoring</div>
  </div></body></html>`;
}

const POLL_INTERVAL_MS  = 2  * 60 * 1000;  // SNMP poll every 2 min
const HISTORY_INTERVAL_MS = 15 * 60 * 1000; // Snapshot every 15 min
const JOB_INTERVAL_MS   = 5  * 60 * 1000;  // IPP jobs every 5 min

let pollTimer = null;
let historyTimer = null;
let jobTimer = null;
let lastHistorySnap = 0;

// Track printers we already alerted on to avoid duplicate notifications
const alertedPrinters = new Set();

function cleanIdentity(value, max = 255) {
  if (value == null) return null;
  const s = String(value).replace(/\s+/g, ' ').trim();
  if (!s) return null;
  if (['unknown', 'n/a', 'na', '-', '--'].includes(s.toLowerCase())) return null;
  return s.slice(0, max);
}

async function updatePrinterIdentityFromSnmp(printerId, data) {
  try {
    const model = cleanIdentity(data?.model_guess, 255);
    const brand = cleanIdentity(data?.brand_guess, 100);
    const serial = cleanIdentity(data?.serial_number, 100);

    if (!model && !brand && !serial) return;

    await pool.query(`
      UPDATE printers
      SET
        model = CASE
          WHEN (model IS NULL OR btrim(model) = '' OR model ILIKE 'unknown%') AND $2 IS NOT NULL
            THEN $2
          ELSE model
        END,
        brand = CASE
          WHEN (brand IS NULL OR btrim(brand) = '' OR brand ILIKE 'unknown%') AND $3 IS NOT NULL
            THEN $3
          ELSE brand
        END,
        serial_number = CASE
          WHEN (serial_number IS NULL OR btrim(serial_number) = '' OR serial_number ILIKE 'unknown%') AND $4 IS NOT NULL
            THEN $4
          ELSE serial_number
        END,
        updated_at = NOW()
      WHERE id = $1
        AND (
          ((model IS NULL OR btrim(model) = '' OR model ILIKE 'unknown%') AND $2 IS NOT NULL)
          OR ((brand IS NULL OR btrim(brand) = '' OR brand ILIKE 'unknown%') AND $3 IS NOT NULL)
          OR ((serial_number IS NULL OR btrim(serial_number) = '' OR serial_number ILIKE 'unknown%') AND $4 IS NOT NULL)
        )
    `, [printerId, model, brand, serial]).catch(() => {});
  } catch (_) {
    // no-op
  }
}

/**
 * Poll all SNMP-enabled printers and upsert live status
 */
async function pollAllPrinters() {
  try {
    const { rows: configs } = await pool.query(`
      SELECT sc.*, p.ip_address, p.name AS printer_name, p.id AS pid
      FROM printer_snmp_config sc
      JOIN printers p ON p.id = sc.printer_id
      WHERE sc.enabled = true
        AND p.ip_address IS NOT NULL
        AND p.ip_address <> ''
        AND p.status != 'retired'
    `);

    if (configs.length === 0) return;

    // Poll in parallel (all printers simultaneously)
    const results = await Promise.all(configs.map(cfg =>
      pollPrinter(cfg.ip_address, cfg.community, cfg.snmp_version, cfg.port)
        .then(data => ({ cfg, data, error: null }))
        .catch(err => ({ cfg, data: null, error: err.message }))
    ));

    const now = new Date();
    const doHistory = (Date.now() - lastHistorySnap) >= HISTORY_INTERVAL_MS;
    if (doHistory) lastHistorySnap = Date.now();

    for (const { cfg, data, error } of results) {
      if (!data) {
        // Update SNMP config last_error
        await pool.query(`
          UPDATE printer_snmp_config SET last_error = $1, updated_at = NOW()
          WHERE printer_id = $2
        `, [error || 'Poll failed', cfg.printer_id]).catch(() => {});
        continue;
      }

      // Upsert live status
      await pool.query(`
        INSERT INTO printer_live_status
          (printer_id, reachable, status, status_detail, printer_status, error_states,
           toner_levels, page_count, sys_descr, sys_name, raw_data, polled_at, updated_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())
        ON CONFLICT (printer_id) DO UPDATE SET
          reachable     = EXCLUDED.reachable,
          status        = EXCLUDED.status,
          status_detail = EXCLUDED.status_detail,
          printer_status= EXCLUDED.printer_status,
          error_states  = EXCLUDED.error_states,
          toner_levels  = EXCLUDED.toner_levels,
          page_count    = EXCLUDED.page_count,
          sys_descr     = EXCLUDED.sys_descr,
          sys_name      = EXCLUDED.sys_name,
          raw_data      = EXCLUDED.raw_data,
          polled_at     = EXCLUDED.polled_at,
          updated_at    = NOW()
      `, [
        cfg.printer_id,
        data.reachable,
        data.status,
        data.status_detail,
        data.printer_status || null,
        JSON.stringify(data.error_states || []),
        JSON.stringify(data.supplies || []),
        data.page_count,
        data.sys_descr,
        data.sys_name,
        JSON.stringify(data),
        data.polled_at,
      ]).catch(err => logger.error(`Live status upsert error for printer ${cfg.printer_id}:`, err.message));

      // Update printer page count if changed
      if (data.page_count != null && data.page_count > 0) {
        await pool.query(`
          UPDATE printers SET total_pages_printed = $1, updated_at = NOW()
          WHERE id = $2 AND total_pages_printed < $1
        `, [data.page_count, cfg.printer_id]).catch(() => {});
      }

      // Clear SNMP last_error on success
      await pool.query(`
        UPDATE printer_snmp_config SET last_error = NULL, updated_at = NOW()
        WHERE printer_id = $1
      `, [cfg.printer_id]).catch(() => {});

      // Fill missing identity data (model/brand/serial) from SNMP
      await updatePrinterIdentityFromSnmp(cfg.printer_id, data);

      // History snapshot
      if (doHistory) {
        await pool.query(`
          INSERT INTO printer_status_history (printer_id, status, reachable, toner_levels, page_count, error_code, recorded_at)
          VALUES ($1,$2,$3,$4,$5,$6,NOW())
        `, [
          cfg.printer_id,
          data.status,
          data.reachable,
          JSON.stringify(data.supplies || []),
          data.page_count,
          data.error_states?.join(', ') || null,
        ]).catch(() => {});
      }

      // Smart alerts (in-app notifications)
      await checkAndNotify(cfg, data);
    }
  } catch (err) {
    logger.error('Printer polling error:', err.message);
  }
}

/**
 * Generate in-app notifications for critical printer events
 */
async function checkAndNotify(cfg, data) {
  try {
    const pid = cfg.printer_id;
    const name = cfg.printer_name;

    // Offline alert (reset when back online)
    const offlineKey = `offline_${pid}`;
    if (!data.reachable || data.status === 'offline') {
      if (!alertedPrinters.has(offlineKey)) {
        alertedPrinters.add(offlineKey);
        await createNotification('warning', `🖨️ طابعة غير متاحة`, `الطابعة "${name}" غير قابلة للوصول عبر الشبكة.`, '/it-management/print-management', `🖨️ Printer Unreachable`, `Printer "${name}" is not accessible over the network.`);
        await createAutoTicket(pid, name, `طابعة غير متاحة: ${name}`, `الطابعة "${name}" غير قابلة للوصول عبر الشبكة — تم إنشاء التذكرة تلقائياً.`, 'high');
        if (!emailAlertedPrinters.has(offlineKey)) {
          emailAlertedPrinters.add(offlineKey);
          sendPrinterAlertEmail(
            `🖨️ Printer Offline: ${name}`,
            printerAlertHtml('🔴', `Printer Offline: ${name}`,
              `<p>Printer <strong>${name}</strong> is unreachable on the network.</p><p style="color:#94a3b8;font-size:12px">A support ticket has been created automatically.</p>`, '#ef4444')
          );
        }
      }
    } else {
      if (alertedPrinters.has(offlineKey)) {
        await autoResolveTickets(pid);
      }
      alertedPrinters.delete(offlineKey);
      emailAlertedPrinters.delete(offlineKey);
    }

    // Error alerts (paper jam, cover open)
    const errors = data.error_states || [];
    for (const errMsg of errors) {
      const errKey = `err_${pid}_${errMsg.replace(/\s+/g, '_')}`;
      if (!alertedPrinters.has(errKey)) {
        alertedPrinters.add(errKey);
        await createNotification('error', `🖨️ خطأ في الطابعة`, `الطابعة "${name}": ${errMsg}`, '/it-management/print-management', `🖨️ Printer Error`, `Printer "${name}": ${errMsg}`);
        await createAutoTicket(pid, name, `خطأ في الطابعة: ${name}`, `الطابعة "${name}": ${errMsg} — تم إنشاء التذكرة تلقائياً.`, 'high');
        if (!emailAlertedPrinters.has(errKey)) {
          emailAlertedPrinters.add(errKey);
          sendPrinterAlertEmail(
            `🖨️ Printer Error: ${name}`,
            printerAlertHtml('⚠️', `Printer Error: ${name}`,
              `<p>Printer <strong>${name}</strong> reported an error:</p><p style="background:#7f1d1d;padding:10px 14px;border-radius:8px;font-weight:600;color:#fca5a5">${errMsg}</p>`, '#f59e0b')
          );
        }
      }
    }
    // Clear error alerts when no errors
    if (errors.length === 0) {
      let hadErrors = false;
      for (const key of [...alertedPrinters]) {
        if (key.startsWith(`err_${pid}_`)) { alertedPrinters.delete(key); hadErrors = true; }
      }
      for (const key of [...emailAlertedPrinters]) {
        if (key.startsWith(`err_${pid}_`)) emailAlertedPrinters.delete(key);
      }
      if (hadErrors) await autoResolveTickets(pid);
    }

    // Toner alerts
    const supplies = data.supplies || [];
    for (const supply of supplies) {
      if (supply?.level_known === false) continue;
      const tonerKey = `toner_${pid}_${supply.color}`;
      if (supply.level_pct <= 5 && !alertedPrinters.has(tonerKey + '_empty')) {
        alertedPrinters.add(tonerKey + '_empty');
        alertedPrinters.delete(tonerKey + '_low');
        await createNotification('error', `🖨️ حبر فارغ`, `الطابعة "${name}": ${supply.color} ${supply.type} فارغ تقريباً (${supply.level_pct}%)`, '/it-management/print-management', `🖨️ Ink Empty`, `Printer "${name}": ${supply.color} ${supply.type} is almost empty (${supply.level_pct}%)`);
        await createAutoTicket(pid, name, `حبر فارغ: ${name} — ${supply.color}`, `الطابعة "${name}": ${supply.color} ${supply.type} فارغ تقريباً (${supply.level_pct}%) — تم إنشاء التذكرة تلقائياً.`, 'medium');
        if (!emailAlertedPrinters.has(tonerKey + '_empty')) {
          emailAlertedPrinters.add(tonerKey + '_empty');
          sendPrinterAlertEmail(
            `🖨️ Toner Empty: ${name} — ${supply.color}`,
            printerAlertHtml('💾', `Toner Empty: ${name}`,
              `<p>Printer <strong>${name}</strong> — <strong style="color:#f87171">${supply.color} ${supply.type}</strong> is at <strong>${supply.level_pct}%</strong>. Please replace immediately.</p>`, '#7c3aed')
          );
        }
      } else if (supply.level_pct <= 15 && !alertedPrinters.has(tonerKey + '_low')) {
        alertedPrinters.add(tonerKey + '_low');
        await createNotification('warning', `🖨️ حبر منخفض`, `الطابعة "${name}": ${supply.color} ${supply.type} منخفض (${supply.level_pct}%)`, '/it-management/print-management', `🖨️ Low Ink`, `Printer "${name}": ${supply.color} ${supply.type} is low (${supply.level_pct}%)`);
        if (!emailAlertedPrinters.has(tonerKey + '_low')) {
          emailAlertedPrinters.add(tonerKey + '_low');
          sendPrinterAlertEmail(
            `🖨️ Toner Low: ${name} — ${supply.color}`,
            printerAlertHtml('⚠️', `Toner Low: ${name}`,
              `<p>Printer <strong>${name}</strong> — <strong style="color:#fbbf24">${supply.color} ${supply.type}</strong> is at <strong>${supply.level_pct}%</strong>. Please reorder soon.</p>`, '#d97706')
          );
        }
      } else if (supply.level_pct > 20) {
        alertedPrinters.delete(tonerKey + '_low');
        alertedPrinters.delete(tonerKey + '_empty');
        emailAlertedPrinters.delete(tonerKey + '_low');
        emailAlertedPrinters.delete(tonerKey + '_empty');
      }
    }
  } catch (err) {
    logger.error('Printer notify error:', err.message);
  }
}

async function createNotification(type, title, message, link, title_en = null, message_en = null) {
  try {
    await pool.query(`
      INSERT INTO notifications (type, title, message, link, created_at, title_en, message_en)
      VALUES ($1, $2, $3, $4, NOW(), $5, $6)
    `, [type, title, message, link, title_en, message_en]);
  } catch (err) {
    // notifications table schema might differ, log and skip
    logger.warn('Failed to create printer notification:', err.message);
  }
}

/**
 * Phase 19.4 — Auto-create incident ticket for critical printer events
 */
async function createAutoTicket(printerId, printerName, title, description, priority) {
  try {
    // Check for existing open ticket for this printer
    const { rows: existing } = await pool.query(`
      SELECT id FROM tickets WHERE device_id = $1 AND category = 'printer' AND status NOT IN ('resolved','closed') LIMIT 1
    `, [printerId]);
    if (existing.length > 0) return; // Already has open ticket

    // Generate ticket number TKT-YYMM-XXXX
    const now = new Date();
    const prefix = `TKT-${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const { rows: [{ count }] } = await pool.query(
      `SELECT COUNT(*)::int AS count FROM tickets WHERE ticket_number LIKE $1`,
      [prefix + '%']
    );
    const ticketNumber = `${prefix}-${String(count + 1).padStart(4, '0')}`;

    await pool.query(`
      INSERT INTO tickets (ticket_number, title, description, category, priority, status, device_id, source, created_at)
      VALUES ($1, $2, $3, 'printer', $4, 'new', $5, 'auto', NOW())
    `, [ticketNumber, title, description, priority || 'medium', printerId]);

    logger.info(`Auto-ticket ${ticketNumber} created for printer ${printerName}`);
  } catch (err) {
    logger.warn('Auto-ticket creation failed:', err.message);
  }
}

/**
 * Phase 19.4 — Auto-resolve tickets when printer comes back online
 */
async function autoResolveTickets(printerId) {
  try {
    await pool.query(`
      UPDATE tickets SET status = 'resolved', updated_at = NOW()
      WHERE device_id = $1 AND category = 'printer' AND source = 'auto' AND status NOT IN ('resolved','closed')
    `, [printerId]);
  } catch (_) {}
}

/**
 * Fetch IPP print jobs for all enabled printers
 */
async function fetchAllPrintJobs() {
  try {
    const { rows: configs } = await pool.query(`
      SELECT sc.printer_id, sc.ipp_port, p.ip_address, p.name AS printer_name
      FROM printer_snmp_config sc
      JOIN printers p ON p.id = sc.printer_id
      WHERE sc.enabled = true AND sc.ipp_enabled = true
        AND p.ip_address IS NOT NULL AND p.ip_address <> ''
        AND p.status != 'retired'
    `);

    for (const cfg of configs) {
      try {
        const jobs = await fetchPrintJobs(cfg.ip_address, cfg.ipp_port || 631);
        for (const job of jobs) {
          // Insert only if job_id not already stored
          await pool.query(`
            INSERT INTO printer_print_jobs
              (printer_id, job_id, username, document_name, pages, color_pages, bw_pages, copies, sides, color_mode, client_host, job_status, started_at, completed_at, source)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
            ON CONFLICT (printer_id, job_id) WHERE job_id IS NOT NULL DO NOTHING
          `, [
            cfg.printer_id,
            job.job_id ? String(job.job_id) : null,
            job.username,
            job.document_name,
            job.pages,
            job.color_pages,
            job.bw_pages,
            job.copies || 1,
            job.sides || null,
            job.color_mode || null,
            job.client_host || null,
            job.job_status,
            job.started_at,
            job.completed_at,
            'ipp',
          ]).catch(() => {});
        }
        // Update quota usage for today
        if (jobs.length > 0) await updateQuotaUsage(cfg.printer_id, jobs);
      } catch (err) {
        logger.warn(`IPP job fetch error for printer ${cfg.printer_id}: ${err.message}`);
      }
    }
  } catch (err) {
    logger.error('fetchAllPrintJobs error:', err.message);
  }
}

async function updateQuotaUsage(printerId, jobs) {
  try {
    // Get department for this printer
    const { rows } = await pool.query(`SELECT department_id FROM printers WHERE id = $1`, [printerId]);
    if (!rows[0]?.department_id) return;

    const deptId = rows[0].department_id;
    const totalPages = jobs.reduce((s, j) => s + (j.pages || 0), 0);
    const colorPages = jobs.reduce((s, j) => s + (j.color_pages || 0), 0);

    if (totalPages === 0) return;

    await pool.query(`
      UPDATE print_quotas
      SET current_usage = current_usage + $1,
          color_usage   = color_usage   + $2,
          status = CASE
            WHEN (current_usage + $1) >= monthly_limit THEN 'exceeded'
            ELSE 'active'
          END,
          updated_at = NOW()
      WHERE department_id = $3
        AND status != 'disabled'
        AND period_start <= CURRENT_DATE
        AND (period_end IS NULL OR period_end >= CURRENT_DATE)
    `, [totalPages, colorPages, deptId]).catch(() => {});
  } catch (_) {}
}

/**
 * Start polling service
 */
function startPrinterPolling() {
  logger.info('🖨️  Printer SNMP polling service starting...');

  // Initial poll immediately
  pollAllPrinters().catch(err => logger.error('Initial printer poll error:', err.message));
  fetchAllPrintJobs().catch(err => logger.error('Initial IPP job fetch error:', err.message));

  pollTimer    = setInterval(pollAllPrinters, POLL_INTERVAL_MS);
  jobTimer     = setInterval(fetchAllPrintJobs, JOB_INTERVAL_MS);

  logger.info(`🖨️  Printer polling: SNMP every ${POLL_INTERVAL_MS / 60000} min, IPP jobs every ${JOB_INTERVAL_MS / 60000} min`);
  return { pollTimer, jobTimer };
}

/**
 * Stop polling service (for graceful shutdown)
 */
function stopPrinterPolling() {
  if (pollTimer)    clearInterval(pollTimer);
  if (historyTimer) clearInterval(historyTimer);
  if (jobTimer)     clearInterval(jobTimer);
  logger.info('🖨️  Printer polling service stopped');
}

module.exports = { startPrinterPolling, stopPrinterPolling, pollAllPrinters, fetchAllPrintJobs };
