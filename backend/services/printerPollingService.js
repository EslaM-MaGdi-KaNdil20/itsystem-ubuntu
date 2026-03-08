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

const POLL_INTERVAL_MS  = 2  * 60 * 1000;  // SNMP poll every 2 min
const HISTORY_INTERVAL_MS = 15 * 60 * 1000; // Snapshot every 15 min
const JOB_INTERVAL_MS   = 5  * 60 * 1000;  // IPP jobs every 5 min

let pollTimer = null;
let historyTimer = null;
let jobTimer = null;
let lastHistorySnap = 0;

// Track printers we already alerted on to avoid duplicate notifications
const alertedPrinters = new Set();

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
        await createNotification('warning', `🖨️ طابعة غير متاحة`, `الطابعة "${name}" غير قابلة للوصول عبر الشبكة.`, '/it-management/print-management');
      }
    } else {
      alertedPrinters.delete(offlineKey);
    }

    // Error alerts (paper jam, cover open)
    const errors = data.error_states || [];
    for (const errMsg of errors) {
      const errKey = `err_${pid}_${errMsg.replace(/\s+/g, '_')}`;
      if (!alertedPrinters.has(errKey)) {
        alertedPrinters.add(errKey);
        await createNotification('error', `🖨️ خطأ في الطابعة`, `الطابعة "${name}": ${errMsg}`, '/it-management/print-management');
      }
    }
    // Clear error alerts when no errors
    if (errors.length === 0) {
      for (const key of [...alertedPrinters]) {
        if (key.startsWith(`err_${pid}_`)) alertedPrinters.delete(key);
      }
    }

    // Toner alerts
    const supplies = data.supplies || [];
    for (const supply of supplies) {
      const tonerKey = `toner_${pid}_${supply.color}`;
      if (supply.level_pct <= 5 && !alertedPrinters.has(tonerKey + '_empty')) {
        alertedPrinters.add(tonerKey + '_empty');
        alertedPrinters.delete(tonerKey + '_low');
        await createNotification('error', `🖨️ حبر فارغ`, `الطابعة "${name}": ${supply.color} ${supply.type} فارغ تقريباً (${supply.level_pct}%)`, '/it-management/print-management');
      } else if (supply.level_pct <= 15 && !alertedPrinters.has(tonerKey + '_low')) {
        alertedPrinters.add(tonerKey + '_low');
        await createNotification('warning', `🖨️ حبر منخفض`, `الطابعة "${name}": ${supply.color} ${supply.type} منخفض (${supply.level_pct}%)`, '/it-management/print-management');
      } else if (supply.level_pct > 20) {
        alertedPrinters.delete(tonerKey + '_low');
        alertedPrinters.delete(tonerKey + '_empty');
      }
    }
  } catch (err) {
    logger.error('Printer notify error:', err.message);
  }
}

async function createNotification(type, title, message, link) {
  try {
    await pool.query(`
      INSERT INTO notifications (type, title, message, link, created_at)
      VALUES ($1, $2, $3, $4, NOW())
    `, [type, title, message, link]);
  } catch (err) {
    // notifications table schema might differ, log and skip
    logger.warn('Failed to create printer notification:', err.message);
  }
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
              (printer_id, job_id, username, document_name, pages, color_pages, bw_pages, job_status, started_at, completed_at, source)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
            ON CONFLICT DO NOTHING
          `, [
            cfg.printer_id,
            job.job_id ? String(job.job_id) : null,
            job.username,
            job.document_name,
            job.pages,
            job.color_pages,
            job.bw_pages,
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
