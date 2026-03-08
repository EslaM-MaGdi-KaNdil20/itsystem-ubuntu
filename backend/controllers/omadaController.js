const pool = require('../config/database');
const { encrypt, decrypt } = require('../utils/encryption');
const logger = require('../utils/logger');
const https = require('https');
const http = require('http');

// ─── HTTP Helper (supports both Open API token and legacy session) ─────────────
async function omadaRequest({ baseUrl, path, method = 'GET', body = null, accessToken = '', cookies = '', csrfToken = '' }) {
  const url = new URL(path, baseUrl);
  const isHttps = url.protocol === 'https:';

  const headers = { 'Content-Type': 'application/json' };
  if (accessToken) headers['Authorization'] = `AccessToken=${accessToken}`;
  if (cookies)     headers['Cookie'] = cookies;
  if (csrfToken)   headers['Csrf-Token'] = csrfToken;

  const options = {
    hostname: url.hostname,
    port: url.port || (isHttps ? 443 : 80),
    path: url.pathname + url.search,
    method,
    headers,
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
        try { resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, headers: res.headers, data: raw }); }
      });
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(); reject(new Error('Request timeout')); });
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ─── Open API: Get Access Token via OAuth2 Client Credentials ─────────────────
async function getOpenApiToken(baseUrl, omadacId, clientId, clientSecret) {
  const res = await omadaRequest({
    baseUrl,
    path: `/openapi/authorize/token?grant_type=client_credentials`,
    method: 'POST',
    body: { omadacId, client_id: clientId, client_secret: clientSecret },
  });
  logger.info(`omada OpenAPI token: errorCode=${res.data?.errorCode}, hasToken=${!!res.data?.result?.accessToken}`);
  if (res.data?.errorCode !== 0) {
    throw new Error(res.data?.msg || res.data?.message || 'Failed to get access token — check Client ID/Secret');
  }
  return res.data.result.accessToken;
}

// ─── Get omadacId from controller info endpoint ───────────────────────────────
async function getOmadacId(baseUrl) {
  const res = await omadaRequest({ baseUrl, path: '/api/info' });
  logger.info(`omada /api/info response: ${JSON.stringify(res.data)}`);
  if (res.data?.result?.omadacId) return res.data.result.omadacId;
  if (res.data?.omadacId) return res.data.omadacId;
  throw new Error('Cannot get omadacId from controller — check controller URL');
}

// ─── Get config from DB ────────────────────────────────────────────────────────
async function getConfig() {
  const { rows } = await pool.query('SELECT * FROM omada_config WHERE is_active = true LIMIT 1');
  if (!rows.length) return null;
  const cfg = rows[0];
  if (cfg.client_secret) cfg.client_secret = decrypt(cfg.client_secret);
  if (cfg.password)      cfg.password = decrypt(cfg.password);
  return cfg;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/config
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getConfig = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, controller_url, omadac_id, client_id, site_name, site_id, is_active, last_sync_at, last_sync_status FROM omada_config LIMIT 1'
    );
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
    const { controller_url, client_id, client_secret, omadac_id } = req.body;
    if (!controller_url || !client_id || !client_secret) {
      return res.status(400).json({ message: 'controller_url و client_id و client_secret مطلوبين' });
    }
    const encSecret = encrypt(client_secret);

    const existing = await pool.query('SELECT id FROM omada_config LIMIT 1');
    if (existing.rows.length) {
      await pool.query(
        `UPDATE omada_config SET controller_url=$1, client_id=$2, client_secret=$3, omadac_id=$4, site_id=NULL, updated_at=NOW() WHERE id=$5`,
        [controller_url, client_id, encSecret, omadac_id || null, existing.rows[0].id]
      );
    } else {
      await pool.query(
        'INSERT INTO omada_config (controller_url, client_id, client_secret, omadac_id) VALUES ($1,$2,$3,$4)',
        [controller_url, client_id, encSecret, omadac_id || null]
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
    const { controller_url, client_id, client_secret } = req.body;

    // Step 1: get omadacId
    const omadacId = await getOmadacId(controller_url);

    // Step 2: get Open API access token
    const accessToken = await getOpenApiToken(controller_url, omadacId, client_id, client_secret);

    // Step 3: get sites via Open API
    const sitesRes = await omadaRequest({
      baseUrl: controller_url,
      path: `/openapi/v1/${omadacId}/sites?page=1&pageSize=100`,
      accessToken,
    });
    logger.info(`omada test-connection sites: ${JSON.stringify(sitesRes.data?.result)}`);
    const sites = sitesRes.data?.result?.data || [];

    // Step 4: save omadacId to DB
    await pool.query(
      'UPDATE omada_config SET omadac_id=$1, updated_at=NOW() WHERE is_active=true',
      [omadacId]
    );

    res.json({
      success: true,
      omadacId,
      sites: sites.map(s => ({ id: s.siteId || s.id, name: s.name })),
      message: `تم الاتصال بنجاح — ${sites.length} موقع موجود`,
    });
  } catch (err) {
    logger.error('omadaController.testConnection', err);
    res.status(400).json({ success: false, message: err.message || 'فشل الاتصال' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// POST /omada/sync  — syncs ALL sites
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.sync = async (req, res) => {
  try {
    const cfg = await getConfig();
    if (!cfg) return res.status(400).json({ message: 'لا توجد إعدادات Omada — أضف Client ID وSecret أولاً' });
    if (!cfg.client_id || !cfg.client_secret) {
      return res.status(400).json({ message: 'Open API غير مفعل — أضف Client ID وClient Secret في الإعدادات' });
    }

    const omadacId = cfg.omadac_id || (await getOmadacId(cfg.controller_url));
    const accessToken = await getOpenApiToken(cfg.controller_url, omadacId, cfg.client_id, cfg.client_secret);

    // ── Get all sites ──────────────────────────────────────────────────────────
    const sitesRes = await omadaRequest({
      baseUrl: cfg.controller_url,
      path: `/openapi/v1/${omadacId}/sites?page=1&pageSize=100`,
      accessToken,
    });
    const sites = sitesRes.data?.result?.data || [];
    logger.info(`omada sync: found ${sites.length} sites: ${sites.map(s=>s.name).join(', ')}`);

    if (!sites.length) {
      return res.status(400).json({ message: 'لا توجد مواقع — تأكد من صلاحيات Open API' });
    }

    // ── Save omadacId ──────────────────────────────────────────────────────────
    await pool.query('UPDATE omada_config SET omadac_id=$1, updated_at=NOW() WHERE id=$2', [omadacId, cfg.id]);

    let totalAps = 0;
    let totalClients = 0;

    // Mark all APs/Clients inactive before re-syncing
    await pool.query('UPDATE omada_aps SET status=0');
    await pool.query('UPDATE omada_clients SET active=false');

    for (const site of sites) {
      const siteId = site.siteId || site.id;
      const siteName = site.name;

      // ── Sync Devices (Access Points) ──────────────────────────────────────
      const eapRes = await omadaRequest({
        baseUrl: cfg.controller_url,
        path: `/openapi/v1/${omadacId}/sites/${siteId}/devices?page=1&pageSize=100`,
        accessToken,
      });
      logger.info(`omada sync devices for site ${siteName}: errorCode=${eapRes.data?.errorCode}, count=${eapRes.data?.result?.totalRows || eapRes.data?.result?.data?.length || 0}`);
      const aps = eapRes.data?.result?.data || [];
      totalAps += aps.length;

      for (const ap of aps) {
        await pool.query(`
          INSERT INTO omada_aps (mac, name, ip_address, model, firmware, status, clients_count, uptime, tx_bytes, rx_bytes, cpu_used, mem_used, site_id, site_name, last_seen_at, synced_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,NOW(),NOW())
          ON CONFLICT (mac) DO UPDATE SET
            name=EXCLUDED.name, ip_address=EXCLUDED.ip_address, model=EXCLUDED.model,
            firmware=EXCLUDED.firmware, status=EXCLUDED.status, clients_count=EXCLUDED.clients_count,
            uptime=EXCLUDED.uptime, tx_bytes=EXCLUDED.tx_bytes, rx_bytes=EXCLUDED.rx_bytes,
            cpu_used=EXCLUDED.cpu_used, mem_used=EXCLUDED.mem_used,
            site_id=EXCLUDED.site_id, site_name=EXCLUDED.site_name,
            last_seen_at=NOW(), synced_at=NOW()
        `, [
          ap.mac,
          ap.name,
          ap.ip || ap.lanIp || ap.wanIp || '',
          ap.modelName || ap.model || '',
          ap.firmwareVersion || ap.version || '',
          ap.status ?? ap.devStatus ?? 0,
          0,          // clients_count: not returned by devices endpoint
          0,          // uptime: returned as string ("8day(s) …"), store 0
          0,          // tx_bytes
          0,          // rx_bytes
          ap.cpuUtil ?? ap.cpuUsage ?? 0,
          ap.memUtil ?? ap.memUsage ?? 0,
          siteId,
          siteName,
        ]);
      }

      // ── Sync Clients ───────────────────────────────────────────────────────
      const clientRes = await omadaRequest({
        baseUrl: cfg.controller_url,
        path: `/openapi/v1/${omadacId}/sites/${siteId}/clients?page=1&pageSize=200`,
        accessToken,
      });
      logger.info(`omada sync Clients for site ${siteName}: errorCode=${clientRes.data?.errorCode}, count=${clientRes.data?.result?.totalRows || clientRes.data?.result?.data?.length || 0}`);
      const clients = clientRes.data?.result?.data || [];
      totalClients += clients.length;

      for (const cl of clients) {
        await pool.query(`
          INSERT INTO omada_clients (mac, hostname, ip_address, ssid, ap_mac, ap_name, signal_level, signal_rank, rx_rate, tx_rate, traffic_down, traffic_up, uptime, active, site_id, site_name, last_seen_at, synced_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true,$14,$15,NOW(),NOW())
          ON CONFLICT (mac) DO UPDATE SET
            hostname=EXCLUDED.hostname, ip_address=EXCLUDED.ip_address, ssid=EXCLUDED.ssid,
            ap_mac=EXCLUDED.ap_mac, ap_name=EXCLUDED.ap_name, signal_level=EXCLUDED.signal_level,
            signal_rank=EXCLUDED.signal_rank, rx_rate=EXCLUDED.rx_rate, tx_rate=EXCLUDED.tx_rate,
            traffic_down=EXCLUDED.traffic_down, traffic_up=EXCLUDED.traffic_up, uptime=EXCLUDED.uptime,
            active=true, site_id=EXCLUDED.site_id, site_name=EXCLUDED.site_name,
            last_seen_at=NOW(), synced_at=NOW()
        `, [
          cl.mac,
          cl.name || cl.hostName || '',
          cl.ip || '',
          cl.ssid || '',
          cl.apMac || '',
          cl.apName || '',
          cl.signalLevel ?? cl.signal ?? 0,
          cl.signalRank ?? 0,
          cl.rxRate || 0,
          cl.txRate || 0,
          cl.trafficDown || cl.download || 0,
          cl.trafficUp   || cl.upload   || 0,
          cl.uptime || 0,
          siteId,
          siteName,
        ]);
      }
    }

    await pool.query(
      `UPDATE omada_config SET last_sync_at=NOW(), last_sync_status='success' WHERE id=$1`,
      [cfg.id]
    );

    res.json({
      message: 'تمت المزامنة بنجاح',
      sites_synced: sites.length,
      aps_synced: totalAps,
      clients_synced: totalClients,
    });
  } catch (err) {
    logger.error('omadaController.sync', err);
    await pool.query(`UPDATE omada_config SET last_sync_at=NOW(), last_sync_status='failed' WHERE is_active=true`);
    res.status(500).json({ message: err.message || 'فشلت المزامنة' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/aps
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getAPs = async (req, res) => {
  try {
    const { site_id } = req.query;
    let query = 'SELECT * FROM omada_aps';
    const params = [];
    if (site_id) { query += ' WHERE site_id=$1'; params.push(site_id); }
    query += ' ORDER BY status DESC, name ASC';
    const { rows } = await pool.query(query, params);
    const { rows: [cfg] } = await pool.query('SELECT last_sync_at, last_sync_status FROM omada_config WHERE is_active=true LIMIT 1');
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
    const { active, ap_mac, search, site_id } = req.query;
    let query = 'SELECT * FROM omada_clients WHERE 1=1';
    const params = [];

    if (active !== undefined) { params.push(active === 'true'); query += ` AND active=$${params.length}`; }
    if (site_id)  { params.push(site_id);         query += ` AND site_id=$${params.length}`; }
    if (ap_mac)   { params.push(ap_mac);           query += ` AND ap_mac=$${params.length}`; }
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
    const [apsR, clientsR, cfg, sitesR] = await Promise.all([
      pool.query('SELECT COUNT(*) total, SUM(CASE WHEN status=1 THEN 1 ELSE 0 END) online, SUM(clients_count) clients FROM omada_aps'),
      pool.query('SELECT COUNT(*) total, SUM(CASE WHEN active=true THEN 1 ELSE 0 END) active FROM omada_clients'),
      pool.query('SELECT last_sync_at, last_sync_status, controller_url FROM omada_config WHERE is_active=true LIMIT 1'),
      pool.query('SELECT DISTINCT site_id, site_name FROM omada_aps WHERE site_id IS NOT NULL ORDER BY site_name'),
    ]);
    res.json({
      aps: { total: +apsR.rows[0].total, online: +apsR.rows[0].online, clients: +apsR.rows[0].clients || 0 },
      clients: { total: +clientsR.rows[0].total, active: +clientsR.rows[0].active },
      config: cfg.rows[0] || null,
      sites: sitesR.rows,
    });
  } catch (err) {
    logger.error('omadaController.getStats', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};
