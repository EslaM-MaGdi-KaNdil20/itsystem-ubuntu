const pool = require('../config/database');
const { encrypt, decrypt } = require('../utils/encryption');
const logger = require('../utils/logger');
const https = require('https');
const http = require('http');

// ─── Helper: make Omada API request ───────────────────────────────────────────
async function omadaRequest({ baseUrl, path, method = 'GET', body = null, cookies = '', token = '', extraHeaders = {} }) {
  const url = new URL(path, baseUrl);
  const isHttps = url.protocol === 'https:';

  const options = {
    hostname: url.hostname,
    port: url.port || (isHttps ? 443 : 80),
    path: url.pathname + url.search,
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookies ? { Cookie: cookies } : {}),
      // Omada Controller v5 requires Csrf-Token header for all authenticated requests
      ...(token ? { 'Csrf-Token': token } : {}),
      ...extraHeaders,
    },
    ...(isHttps ? { rejectUnauthorized: false } : {}),
  };

  if (body) {
    const data = JSON.stringify(body);
    options.headers['Content-Length'] = Buffer.byteLength(data);
  }

  return new Promise((resolve, reject) => {
    const lib = isHttps ? https : http;
    const req = lib.request(options, (res) => {
      let raw = '';
      res.on('data', chunk => { raw += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(raw) });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, data: raw });
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(); reject(new Error('timeout')); });
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ─── Get omadacId from controller ─────────────────────────────────────────────
async function getOmadacId(baseUrl) {
  const res = await omadaRequest({ baseUrl, path: '/api/info' });
  if (res.data?.result?.omadacId) return res.data.result.omadacId;
  throw new Error('Cannot get omadacId from controller');
}

// ─── Login and get session cookie ─────────────────────────────────────────────
async function omadaLogin(baseUrl, omadacId, username, password) {
  const loginRes = await omadaRequest({
    baseUrl,
    path: `/${omadacId}/api/v2/login`,
    method: 'POST',
    body: { username, password },
  });

  if (loginRes.data?.errorCode !== 0) {
    throw new Error(loginRes.data?.msg || loginRes.data?.message || 'Login failed — check username/password');
  }

  const setCookie = loginRes.headers['set-cookie'];
  const token = loginRes.data?.result?.token;
  let cookies = setCookie ? setCookie.map(c => c.split(';')[0]).join('; ') : '';
  // Omada v5: token is the CSRF token AND session ID
  if (token) {
    const existing = cookies ? cookies + '; ' : '';
    cookies = `${existing}TPOMADA_SESSIONID=${token}`;
  }

  return { cookies, token: token || '' };
}

// ─── Get config from DB ────────────────────────────────────────────────────────
async function getConfig() {
  const { rows } = await pool.query('SELECT * FROM omada_config WHERE is_active = true LIMIT 1');
  if (!rows.length) return null;
  const cfg = rows[0];
  cfg.password = decrypt(cfg.password);
  return cfg;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/config
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getConfig = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, controller_url, username, site_name, site_id, omadac_id, is_active, last_sync_at, last_sync_status FROM omada_config LIMIT 1');
    res.json({ config: rows[0] || null });
  } catch (err) {
    logger.error('omadaController.getConfig', err);
    res.status(500).json({ message: 'حدث خطأ أثناء جلب الإعدادات' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// PUT /omada/config
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.saveConfig = async (req, res) => {
  try {
    const { controller_url, username, password, site_name } = req.body;
    const encPass = encrypt(password);

    const existing = await pool.query('SELECT id FROM omada_config LIMIT 1');
    if (existing.rows.length) {
      const updateFields = ['controller_url = $1', 'username = $2', 'site_name = $3', 'updated_at = NOW()'];
      const params = [controller_url, username, site_name || 'Default'];
      if (password) { updateFields.push(`password = $${params.length + 1}`); params.push(encPass); }
      params.push(existing.rows[0].id);
      await pool.query(`UPDATE omada_config SET ${updateFields.join(', ')} WHERE id = $${params.length}`, params);
    } else {
      await pool.query(
        'INSERT INTO omada_config (controller_url, username, password, site_name) VALUES ($1, $2, $3, $4)',
        [controller_url, username, encPass, site_name || 'Default']
      );
    }
    res.json({ message: 'تم حفظ الإعدادات بنجاح' });
  } catch (err) {
    logger.error('omadaController.saveConfig', err);
    res.status(500).json({ message: 'حدث خطأ أثناء حفظ الإعدادات' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// POST /omada/test-connection
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.testConnection = async (req, res) => {
  try {
    const { controller_url, username, password } = req.body;

    // Step 1: get omadacId
    const omadacId = await getOmadacId(controller_url);

    // Step 2: login
    const { cookies, token } = await omadaLogin(controller_url, omadacId, username, password);

    // Step 3: get sites (pass Csrf-Token header for Omada v5)
    const sitesRes = await omadaRequest({
      baseUrl: controller_url,
      path: `/${omadacId}/api/v2/sites?pageSize=10&currentPage=1`,
      cookies,
      token,
    });

    const sites = sitesRes.data?.result?.data || [];

    // Step 4: save omadacId to DB if config exists
    await pool.query(
      'UPDATE omada_config SET omadac_id = $1, updated_at = NOW() WHERE is_active = true',
      [omadacId]
    );

    res.json({
      success: true,
      omadacId,
      sites: sites.map(s => ({ id: s.id, name: s.name })),
      message: `تم الاتصال بنجاح — ${sites.length} موقع موجود`,
    });
  } catch (err) {
    logger.error('omadaController.testConnection', err);
    res.status(400).json({ success: false, message: err.message || 'فشل الاتصال بالـ Controller' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// POST /omada/sync
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.sync = async (req, res) => {
  try {
    const cfg = await getConfig();
    if (!cfg) return res.status(400).json({ message: 'لا توجد إعدادات Omada — أضف الإعدادات أولاً' });

    const omadacId = cfg.omadac_id || (await getOmadacId(cfg.controller_url));
    const { cookies, token } = await omadaLogin(cfg.controller_url, omadacId, cfg.username, cfg.password);

    // Get sites to find siteId
    let siteId = cfg.site_id;
    if (!siteId) {
      const sitesRes = await omadaRequest({
        baseUrl: cfg.controller_url,
        path: `/${omadacId}/api/v2/sites?pageSize=50&currentPage=1`,
        cookies,
        token,
      });
      const sites = sitesRes.data?.result?.data || [];
      const target = sites.find(s => s.name === cfg.site_name) || sites[0];
      if (target) {
        siteId = target.id;
      } else {
        // Omada always has a "Default" site — use it as fallback
        siteId = 'Default';
        logger.warn(`omadaController.sync — no sites returned from API, falling back to siteId='Default'. sitesRes.errorCode=${sitesRes.data?.errorCode}`);
      }
      await pool.query('UPDATE omada_config SET site_id = $1, omadac_id = $2 WHERE id = $3', [siteId, omadacId, cfg.id]);
    }

    // ── Sync APs ──────────────────────────────────────────────────────────────
    const apRes = await omadaRequest({
      baseUrl: cfg.controller_url,
      path: `/${omadacId}/api/v2/sites/${siteId}/aps?pageSize=100&currentPage=1`,
      cookies,
      token,
    });
    const aps = apRes.data?.result?.data || [];

    for (const ap of aps) {
      await pool.query(`
        INSERT INTO omada_aps (mac, name, ip_address, model, firmware, status, clients_count, uptime, tx_bytes, rx_bytes, cpu_used, mem_used, last_seen_at, synced_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW(),NOW())
        ON CONFLICT (mac) DO UPDATE SET
          name = EXCLUDED.name, ip_address = EXCLUDED.ip_address, model = EXCLUDED.model,
          firmware = EXCLUDED.firmware, status = EXCLUDED.status, clients_count = EXCLUDED.clients_count,
          uptime = EXCLUDED.uptime, tx_bytes = EXCLUDED.tx_bytes, rx_bytes = EXCLUDED.rx_bytes,
          cpu_used = EXCLUDED.cpu_used, mem_used = EXCLUDED.mem_used, last_seen_at = NOW(), synced_at = NOW()
      `, [
        ap.mac, ap.name, ap.ip, ap.model, ap.firmwareVersion,
        ap.status || 0, ap.clientNum || 0, ap.uptime || 0,
        ap.txBytes || 0, ap.rxBytes || 0, ap.cpuUtil || 0, ap.memUtil || 0,
      ]);
    }

    // ── Sync Clients ──────────────────────────────────────────────────────────
    const clientRes = await omadaRequest({
      baseUrl: cfg.controller_url,
      path: `/${omadacId}/api/v2/sites/${siteId}/clients?pageSize=200&currentPage=1&filters.active=true`,
      cookies,
      token,
    });
    const clients = clientRes.data?.result?.data || [];

    // Mark all inactive first
    await pool.query('UPDATE omada_clients SET active = false');

    for (const cl of clients) {
      await pool.query(`
        INSERT INTO omada_clients (mac, hostname, ip_address, ssid, ap_mac, ap_name, signal_level, signal_rank, rx_rate, tx_rate, traffic_down, traffic_up, uptime, active, last_seen_at, synced_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true,NOW(),NOW())
        ON CONFLICT (mac) DO UPDATE SET
          hostname = EXCLUDED.hostname, ip_address = EXCLUDED.ip_address, ssid = EXCLUDED.ssid,
          ap_mac = EXCLUDED.ap_mac, ap_name = EXCLUDED.ap_name, signal_level = EXCLUDED.signal_level,
          signal_rank = EXCLUDED.signal_rank, rx_rate = EXCLUDED.rx_rate, tx_rate = EXCLUDED.tx_rate,
          traffic_down = EXCLUDED.traffic_down, traffic_up = EXCLUDED.traffic_up, uptime = EXCLUDED.uptime,
          active = true, last_seen_at = NOW(), synced_at = NOW()
      `, [
        cl.mac, cl.name || cl.hostname || '', cl.ip, cl.ssid,
        cl.apMac, cl.apName, cl.signalLevel || 0, cl.signalRank || 0,
        cl.rxRate || 0, cl.txRate || 0, cl.trafficDown || 0, cl.trafficUp || 0, cl.uptime || 0,
      ]);
    }

    await pool.query(`UPDATE omada_config SET last_sync_at = NOW(), last_sync_status = 'success' WHERE id = $1`, [cfg.id]);

    res.json({
      message: 'تمت المزامنة بنجاح',
      aps_synced: aps.length,
      clients_synced: clients.length,
    });
  } catch (err) {
    logger.error('omadaController.sync', err);
    await pool.query(`UPDATE omada_config SET last_sync_at = NOW(), last_sync_status = 'failed' WHERE is_active = true`);
    res.status(500).json({ message: err.message || 'فشلت المزامنة' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/aps
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getAPs = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM omada_aps ORDER BY status DESC, name ASC');
    const { rows: [cfg] } = await pool.query('SELECT last_sync_at, last_sync_status FROM omada_config WHERE is_active = true LIMIT 1');
    res.json({ aps: rows, last_sync: cfg || null });
  } catch (err) {
    logger.error('omadaController.getAPs', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/clients
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getClients = async (req, res) => {
  try {
    const { active, ap_mac, search } = req.query;
    let query = 'SELECT * FROM omada_clients WHERE 1=1';
    const params = [];

    if (active !== undefined) {
      params.push(active === 'true');
      query += ` AND active = $${params.length}`;
    }
    if (ap_mac) {
      params.push(ap_mac);
      query += ` AND ap_mac = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (hostname ILIKE $${params.length} OR ip_address ILIKE $${params.length} OR mac ILIKE $${params.length} OR ssid ILIKE $${params.length})`;
    }

    query += ' ORDER BY active DESC, last_seen_at DESC LIMIT 500';
    const { rows } = await pool.query(query, params);
    res.json({ clients: rows });
  } catch (err) {
    logger.error('omadaController.getClients', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/stats
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getStats = async (req, res) => {
  try {
    const [apsR, clientsR, cfg] = await Promise.all([
      pool.query('SELECT COUNT(*) total, SUM(CASE WHEN status=1 THEN 1 ELSE 0 END) online, SUM(clients_count) clients FROM omada_aps'),
      pool.query('SELECT COUNT(*) total, SUM(CASE WHEN active=true THEN 1 ELSE 0 END) active FROM omada_clients'),
      pool.query('SELECT last_sync_at, last_sync_status, controller_url FROM omada_config WHERE is_active=true LIMIT 1'),
    ]);
    res.json({
      aps: { total: +apsR.rows[0].total, online: +apsR.rows[0].online, clients: +apsR.rows[0].clients || 0 },
      clients: { total: +clientsR.rows[0].total, active: +clientsR.rows[0].active },
      config: cfg.rows[0] || null,
    });
  } catch (err) {
    logger.error('omadaController.getStats', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};
