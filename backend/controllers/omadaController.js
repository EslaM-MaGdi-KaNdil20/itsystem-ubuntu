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

      // ── Sync Devices (Access Points) — paginated ─────────────────────────
      let apPage = 1;
      let apHasMore = true;
      while (apHasMore) {
        const eapRes = await omadaRequest({
          baseUrl: cfg.controller_url,
          path: `/openapi/v1/${omadacId}/sites/${siteId}/devices?page=${apPage}&pageSize=100`,
          accessToken,
        });
        logger.info(`omada sync devices for site ${siteName} page ${apPage}: errorCode=${eapRes.data?.errorCode}, count=${eapRes.data?.result?.totalRows || eapRes.data?.result?.data?.length || 0}`);
        const aps = eapRes.data?.result?.data || [];
        totalAps += aps.length;

        for (const ap of aps) {
          await pool.query(`
            INSERT INTO omada_aps (mac, name, ip_address, model, firmware, status, clients_count, uptime, tx_bytes, rx_bytes, cpu_used, mem_used, site_id, site_name, channel_2g, channel_5g, tx_power_2g, tx_power_5g, radio_mode_2g, radio_mode_5g, led_setting, mesh_role, uplink_mac, last_seen_at, synced_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,NOW(),NOW())
            ON CONFLICT (mac) DO UPDATE SET
              name=EXCLUDED.name, ip_address=EXCLUDED.ip_address, model=EXCLUDED.model,
              firmware=EXCLUDED.firmware, status=EXCLUDED.status, clients_count=EXCLUDED.clients_count,
              uptime=EXCLUDED.uptime, tx_bytes=EXCLUDED.tx_bytes, rx_bytes=EXCLUDED.rx_bytes,
              cpu_used=EXCLUDED.cpu_used, mem_used=EXCLUDED.mem_used,
              site_id=EXCLUDED.site_id, site_name=EXCLUDED.site_name,
              channel_2g=EXCLUDED.channel_2g, channel_5g=EXCLUDED.channel_5g,
              tx_power_2g=EXCLUDED.tx_power_2g, tx_power_5g=EXCLUDED.tx_power_5g,
              radio_mode_2g=EXCLUDED.radio_mode_2g, radio_mode_5g=EXCLUDED.radio_mode_5g,
              led_setting=EXCLUDED.led_setting, mesh_role=EXCLUDED.mesh_role, uplink_mac=EXCLUDED.uplink_mac,
              last_seen_at=NOW(), synced_at=NOW()
          `, [
            ap.mac,
            ap.name,
            ap.ip || ap.lanIp || ap.wanIp || '',
            ap.modelName || ap.model || '',
            ap.firmwareVersion || ap.version || '',
            ap.status ?? ap.devStatus ?? 0,
            0,
            0,
            0,
            0,
            ap.cpuUtil ?? ap.cpuUsage ?? 0,
            ap.memUtil ?? ap.memUsage ?? 0,
            siteId,
            siteName,
            ap.channel2g ?? ap.radioConfig2g?.channel ?? 0,
            ap.channel5g ?? ap.radioConfig5g?.channel ?? 0,
            ap.txPower2g ?? ap.radioConfig2g?.txPower ?? 0,
            ap.txPower5g ?? ap.radioConfig5g?.txPower ?? 0,
            ap.radioMode2g ?? ap.radioConfig2g?.radioMode ?? null,
            ap.radioMode5g ?? ap.radioConfig5g?.radioMode ?? null,
            ap.ledSetting ?? 0,
            ap.meshRole ?? null,
            ap.uplinkMac ?? null,
          ]);
        }

        // Check if more pages exist
        const totalRows = eapRes.data?.result?.totalRows || 0;
        apHasMore = apPage * 100 < totalRows;
        apPage++;
      }

      // ── Sync Clients — paginated ──────────────────────────────────────────
      let clPage = 1;
      let clHasMore = true;
      while (clHasMore) {
        const clientRes = await omadaRequest({
          baseUrl: cfg.controller_url,
          path: `/openapi/v1/${omadacId}/sites/${siteId}/clients?page=${clPage}&pageSize=200`,
          accessToken,
        });
        logger.info(`omada sync Clients for site ${siteName} page ${clPage}: errorCode=${clientRes.data?.errorCode}, count=${clientRes.data?.result?.totalRows || clientRes.data?.result?.data?.length || 0}`);
        const clients = clientRes.data?.result?.data || [];
        totalClients += clients.length;

        for (const cl of clients) {
          await pool.query(`
            INSERT INTO omada_clients (mac, hostname, ip_address, ssid, ap_mac, ap_name, signal_level, signal_rank, rx_rate, tx_rate, traffic_down, traffic_up, uptime, active, site_id, site_name, os, device_type, device_category, band, wifi_mode, channel, radio_id, vlan_id, last_seen_at, synced_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,NOW(),NOW())
            ON CONFLICT (mac) DO UPDATE SET
              hostname=EXCLUDED.hostname, ip_address=EXCLUDED.ip_address, ssid=EXCLUDED.ssid,
              ap_mac=EXCLUDED.ap_mac, ap_name=EXCLUDED.ap_name, signal_level=EXCLUDED.signal_level,
              signal_rank=EXCLUDED.signal_rank, rx_rate=EXCLUDED.rx_rate, tx_rate=EXCLUDED.tx_rate,
              traffic_down=EXCLUDED.traffic_down, traffic_up=EXCLUDED.traffic_up, uptime=EXCLUDED.uptime,
              active=true, site_id=EXCLUDED.site_id, site_name=EXCLUDED.site_name,
              os=EXCLUDED.os, device_type=EXCLUDED.device_type, device_category=EXCLUDED.device_category,
              band=EXCLUDED.band, wifi_mode=EXCLUDED.wifi_mode, channel=EXCLUDED.channel,
              radio_id=EXCLUDED.radio_id, vlan_id=EXCLUDED.vlan_id,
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
            cl.os || cl.deviceType || '',
            cl.deviceType || '',
            cl.deviceCategory || '',
            cl.band || (cl.radioId === 0 ? '2.4 GHz' : cl.radioId === 1 ? '5 GHz' : ''),
            cl.dot11Protocol || cl.wifiMode || '',
            cl.channel || 0,
            cl.radioId ?? 0,
            cl.vlanId || 0,
          ]);

          // Save to history
          await pool.query(`
            INSERT INTO omada_client_history (mac, hostname, ip_address, ssid, ap_mac, ap_name, signal_level, rx_rate, tx_rate, traffic_down, traffic_up, site_id, site_name, os, band, wifi_mode, channel)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
          `, [
            cl.mac,
            cl.name || cl.hostName || '',
            cl.ip || '',
            cl.ssid || '',
            cl.apMac || '',
            cl.apName || '',
            cl.signalLevel ?? cl.signal ?? 0,
            cl.rxRate || 0,
            cl.txRate || 0,
            cl.trafficDown || cl.download || 0,
            cl.trafficUp   || cl.upload   || 0,
            siteId,
            siteName,
            cl.os || cl.deviceType || '',
            cl.band || (cl.radioId === 0 ? '2.4 GHz' : cl.radioId === 1 ? '5 GHz' : ''),
            cl.dot11Protocol || cl.wifiMode || '',
            cl.channel || 0,
          ]);
        }

        const totalRows = clientRes.data?.result?.totalRows || 0;
        clHasMore = clPage * 200 < totalRows;
        clPage++;
      }
    }

    // Update clients_count per AP
    await pool.query(`
      UPDATE omada_aps SET clients_count = (
        SELECT COUNT(*) FROM omada_clients WHERE ap_mac = omada_aps.mac AND active = true
      )
    `);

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
    const { active, ap_mac, search, site_id, page = 1, pageSize = 50 } = req.query;
    let query = 'SELECT * FROM omada_clients WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) FROM omada_clients WHERE 1=1';
    const params = [];
    const countParams = [];

    if (active !== undefined) { params.push(active === 'true'); countParams.push(active === 'true'); const idx = params.length; query += ` AND active=$${idx}`; countQuery += ` AND active=$${idx}`; }
    if (site_id)  { params.push(site_id); countParams.push(site_id); const idx = params.length; query += ` AND site_id=$${idx}`; countQuery += ` AND site_id=$${idx}`; }
    if (ap_mac)   { params.push(ap_mac); countParams.push(ap_mac); const idx = params.length; query += ` AND ap_mac=$${idx}`; countQuery += ` AND ap_mac=$${idx}`; }
    if (search) {
      params.push(`%${search}%`); countParams.push(`%${search}%`);
      const idx = params.length;
      query += ` AND (hostname ILIKE $${idx} OR ip_address ILIKE $${idx} OR mac ILIKE $${idx} OR ssid ILIKE $${idx})`;
      countQuery += ` AND (hostname ILIKE $${idx} OR ip_address ILIKE $${idx} OR mac ILIKE $${idx} OR ssid ILIKE $${idx})`;
    }

    const { rows: [{ count: total }] } = await pool.query(countQuery, countParams);
    const pg = Math.max(1, +page);
    const ps = Math.min(200, Math.max(10, +pageSize));
    const offset = (pg - 1) * ps;
    params.push(ps); query += ` ORDER BY active DESC, last_seen_at DESC LIMIT $${params.length}`;
    params.push(offset); query += ` OFFSET $${params.length}`;
    const { rows } = await pool.query(query, params);
    res.json({ clients: rows, total: +total, page: pg, pageSize: ps, totalPages: Math.ceil(+total / ps) });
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
    const [apsR, clientsR, cfg, sitesR, bwR] = await Promise.all([
      pool.query('SELECT COUNT(*) total, SUM(CASE WHEN status=1 THEN 1 ELSE 0 END) online, SUM(clients_count) ap_clients FROM omada_aps'),
      pool.query('SELECT COUNT(*) total, SUM(CASE WHEN active=true THEN 1 ELSE 0 END) active, SUM(traffic_down) total_down, SUM(traffic_up) total_up FROM omada_clients'),
      pool.query('SELECT last_sync_at, last_sync_status, controller_url, site_name FROM omada_config WHERE is_active=true LIMIT 1'),
      pool.query('SELECT DISTINCT site_id, site_name FROM omada_aps WHERE site_id IS NOT NULL ORDER BY site_name'),
      pool.query('SELECT SUM(traffic_down+traffic_up) total_bw FROM omada_clients WHERE active=true'),
    ]);
    const config = cfg.rows[0] || {};
    res.json({
      total_aps: +apsR.rows[0].total,
      online_aps: +(apsR.rows[0].online || 0),
      total_clients: +clientsR.rows[0].total,
      active_clients: +(clientsR.rows[0].active || 0),
      total_download: +(clientsR.rows[0].total_down || 0),
      total_upload: +(clientsR.rows[0].total_up || 0),
      total_bandwidth: +(bwR.rows[0].total_bw || 0),
      last_sync_at: config.last_sync_at || null,
      last_sync_status: config.last_sync_status || null,
      controller_url: config.controller_url || null,
      site_name: config.site_name || null,
      sites: sitesR.rows,
    });
  } catch (err) {
    logger.error('omadaController.getStats', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/dashboard — advanced analytics
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getDashboard = async (req, res) => {
  try {
    const [topBw, weakSignal, apLoad, trafficByAp, recentHistory] = await Promise.all([
      // Top 10 clients by bandwidth
      pool.query(`
        SELECT mac, hostname, ip_address, ssid, ap_name, traffic_down, traffic_up,
               (traffic_down + traffic_up) AS total_traffic, signal_level, active
        FROM omada_clients ORDER BY total_traffic DESC LIMIT 10
      `),
      // Weak signal clients (signal < 20)
      pool.query(`
        SELECT mac, hostname, ip_address, ssid, ap_name, signal_level, active
        FROM omada_clients WHERE signal_level > 0 AND signal_level < 20 AND active=true
        ORDER BY signal_level ASC LIMIT 20
      `),
      // AP load distribution
      pool.query(`
        SELECT mac, name, ip_address, model, status, clients_count, cpu_used, mem_used, site_name
        FROM omada_aps ORDER BY clients_count DESC
      `),
      // Traffic per AP
      pool.query(`
        SELECT c.ap_mac, c.ap_name, COUNT(*) clients,
               SUM(c.traffic_down) total_down, SUM(c.traffic_up) total_up
        FROM omada_clients c WHERE c.active=true AND c.ap_mac IS NOT NULL AND c.ap_mac != ''
        GROUP BY c.ap_mac, c.ap_name ORDER BY total_down DESC
      `),
      // Recent connection history (last 24h unique clients)
      pool.query(`
        SELECT DISTINCT ON (mac) mac, hostname, ap_name, ssid, seen_at
        FROM omada_client_history WHERE seen_at > NOW() - INTERVAL '24 hours'
        ORDER BY mac, seen_at DESC LIMIT 50
      `),
    ]);

    res.json({
      top_bandwidth: topBw.rows,
      weak_signal: weakSignal.rows,
      ap_load: apLoad.rows,
      traffic_by_ap: trafficByAp.rows,
      recent_connections: recentHistory.rows,
    });
  } catch (err) {
    logger.error('omadaController.getDashboard', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/client-history/:mac — history for a specific MAC
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getClientHistory = async (req, res) => {
  try {
    const { mac } = req.params;
    if (!mac) return res.status(400).json({ message: 'MAC address required' });
    const { rows } = await pool.query(
      `SELECT * FROM omada_client_history WHERE mac = $1 ORDER BY seen_at DESC LIMIT 200`,
      [mac]
    );
    // Also get current state
    const { rows: current } = await pool.query('SELECT * FROM omada_clients WHERE mac=$1', [mac]);
    res.json({ history: rows, current: current[0] || null });
  } catch (err) {
    logger.error('omadaController.getClientHistory', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Internal auto-sync (called by cron, no req/res)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.autoSync = async () => {
  try {
    const cfg = await getConfig();
    if (!cfg || !cfg.client_id || !cfg.client_secret) return;

    const omadacId = cfg.omadac_id || (await getOmadacId(cfg.controller_url));
    const accessToken = await getOpenApiToken(cfg.controller_url, omadacId, cfg.client_id, cfg.client_secret);

    const sitesRes = await omadaRequest({
      baseUrl: cfg.controller_url,
      path: `/openapi/v1/${omadacId}/sites?page=1&pageSize=100`,
      accessToken,
    });
    const sites = sitesRes.data?.result?.data || [];
    if (!sites.length) return;

    await pool.query('UPDATE omada_config SET omadac_id=$1, updated_at=NOW() WHERE id=$2', [omadacId, cfg.id]);
    await pool.query('UPDATE omada_aps SET status=0');
    await pool.query('UPDATE omada_clients SET active=false');

    let totalAps = 0, totalClients = 0;
    for (const site of sites) {
      const siteId = site.siteId || site.id;
      const siteName = site.name;

      // Paginated AP sync
      let apPage = 1, apHasMore = true;
      while (apHasMore) {
        const eapRes = await omadaRequest({ baseUrl: cfg.controller_url, path: `/openapi/v1/${omadacId}/sites/${siteId}/devices?page=${apPage}&pageSize=100`, accessToken });
        const aps = eapRes.data?.result?.data || [];
        totalAps += aps.length;
        for (const ap of aps) {
          await pool.query(`INSERT INTO omada_aps (mac,name,ip_address,model,firmware,status,clients_count,uptime,tx_bytes,rx_bytes,cpu_used,mem_used,site_id,site_name,channel_2g,channel_5g,tx_power_2g,tx_power_5g,radio_mode_2g,radio_mode_5g,led_setting,mesh_role,uplink_mac,last_seen_at,synced_at) VALUES ($1,$2,$3,$4,$5,$6,0,0,0,0,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,NOW(),NOW()) ON CONFLICT (mac) DO UPDATE SET name=EXCLUDED.name,ip_address=EXCLUDED.ip_address,model=EXCLUDED.model,firmware=EXCLUDED.firmware,status=EXCLUDED.status,cpu_used=EXCLUDED.cpu_used,mem_used=EXCLUDED.mem_used,site_id=EXCLUDED.site_id,site_name=EXCLUDED.site_name,channel_2g=EXCLUDED.channel_2g,channel_5g=EXCLUDED.channel_5g,tx_power_2g=EXCLUDED.tx_power_2g,tx_power_5g=EXCLUDED.tx_power_5g,radio_mode_2g=EXCLUDED.radio_mode_2g,radio_mode_5g=EXCLUDED.radio_mode_5g,led_setting=EXCLUDED.led_setting,mesh_role=EXCLUDED.mesh_role,uplink_mac=EXCLUDED.uplink_mac,last_seen_at=NOW(),synced_at=NOW()`,
            [ap.mac, ap.name, ap.ip||ap.lanIp||'', ap.modelName||ap.model||'', ap.firmwareVersion||ap.version||'', ap.status??ap.devStatus??0, ap.cpuUtil??0, ap.memUtil??0, siteId, siteName, ap.channel2g??ap.radioConfig2g?.channel??0, ap.channel5g??ap.radioConfig5g?.channel??0, ap.txPower2g??ap.radioConfig2g?.txPower??0, ap.txPower5g??ap.radioConfig5g?.txPower??0, ap.radioMode2g??ap.radioConfig2g?.radioMode??null, ap.radioMode5g??ap.radioConfig5g?.radioMode??null, ap.ledSetting??0, ap.meshRole??null, ap.uplinkMac??null]);
        }
        apHasMore = apPage * 100 < (eapRes.data?.result?.totalRows || 0);
        apPage++;
      }

      // Paginated client sync
      let clPage = 1, clHasMore = true;
      while (clHasMore) {
        const clientRes = await omadaRequest({ baseUrl: cfg.controller_url, path: `/openapi/v1/${omadacId}/sites/${siteId}/clients?page=${clPage}&pageSize=200`, accessToken });
        const clients = clientRes.data?.result?.data || [];
        totalClients += clients.length;
        for (const cl of clients) {
          await pool.query(`INSERT INTO omada_clients (mac,hostname,ip_address,ssid,ap_mac,ap_name,signal_level,signal_rank,rx_rate,tx_rate,traffic_down,traffic_up,uptime,active,site_id,site_name,os,device_type,device_category,band,wifi_mode,channel,radio_id,vlan_id,last_seen_at,synced_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,NOW(),NOW()) ON CONFLICT (mac) DO UPDATE SET hostname=EXCLUDED.hostname,ip_address=EXCLUDED.ip_address,ssid=EXCLUDED.ssid,ap_mac=EXCLUDED.ap_mac,ap_name=EXCLUDED.ap_name,signal_level=EXCLUDED.signal_level,signal_rank=EXCLUDED.signal_rank,rx_rate=EXCLUDED.rx_rate,tx_rate=EXCLUDED.tx_rate,traffic_down=EXCLUDED.traffic_down,traffic_up=EXCLUDED.traffic_up,uptime=EXCLUDED.uptime,active=true,site_id=EXCLUDED.site_id,site_name=EXCLUDED.site_name,os=EXCLUDED.os,device_type=EXCLUDED.device_type,device_category=EXCLUDED.device_category,band=EXCLUDED.band,wifi_mode=EXCLUDED.wifi_mode,channel=EXCLUDED.channel,radio_id=EXCLUDED.radio_id,vlan_id=EXCLUDED.vlan_id,last_seen_at=NOW(),synced_at=NOW()`,
            [cl.mac, cl.name||cl.hostName||'', cl.ip||'', cl.ssid||'', cl.apMac||'', cl.apName||'', cl.signalLevel??cl.signal??0, cl.signalRank??0, cl.rxRate||0, cl.txRate||0, cl.trafficDown||cl.download||0, cl.trafficUp||cl.upload||0, cl.uptime||0, siteId, siteName, cl.os||cl.deviceType||'', cl.deviceType||'', cl.deviceCategory||'', cl.band||(cl.radioId===0?'2.4 GHz':cl.radioId===1?'5 GHz':''), cl.dot11Protocol||cl.wifiMode||'', cl.channel||0, cl.radioId??0, cl.vlanId||0]);
          await pool.query(`INSERT INTO omada_client_history (mac,hostname,ip_address,ssid,ap_mac,ap_name,signal_level,rx_rate,tx_rate,traffic_down,traffic_up,site_id,site_name,os,band,wifi_mode,channel) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
            [cl.mac, cl.name||cl.hostName||'', cl.ip||'', cl.ssid||'', cl.apMac||'', cl.apName||'', cl.signalLevel??cl.signal??0, cl.rxRate||0, cl.txRate||0, cl.trafficDown||cl.download||0, cl.trafficUp||cl.upload||0, siteId, siteName, cl.os||cl.deviceType||'', cl.band||(cl.radioId===0?'2.4 GHz':cl.radioId===1?'5 GHz':''), cl.dot11Protocol||cl.wifiMode||'', cl.channel||0]);
        }
        clHasMore = clPage * 200 < (clientRes.data?.result?.totalRows || 0);
        clPage++;
      }
    }

    await pool.query(`UPDATE omada_aps SET clients_count = (SELECT COUNT(*) FROM omada_clients WHERE ap_mac = omada_aps.mac AND active = true)`);
    await pool.query(`UPDATE omada_config SET last_sync_at=NOW(), last_sync_status='success' WHERE id=$1`, [cfg.id]);
    logger.info(`omada auto-sync complete: ${totalAps} APs, ${totalClients} clients`);
  } catch (err) {
    logger.error('omada auto-sync failed:', err.message);
    await pool.query(`UPDATE omada_config SET last_sync_at=NOW(), last_sync_status='failed' WHERE is_active=true`).catch(() => {});
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/history-stats — time-series data for charts
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getHistoryStats = async (req, res) => {
  try {
    const range = req.query.range || '24h';
    let interval, trunc, limit;
    if (range === '7d')  { interval = '7 days';  trunc = 'hour'; limit = 168; }
    else if (range === '30d') { interval = '30 days'; trunc = 'day';  limit = 30; }
    else                 { interval = '24 hours'; trunc = 'hour'; limit = 24; }

    // Client count over time
    const clientsOverTime = await pool.query(`
      SELECT date_trunc($1, seen_at) AS time_bucket,
             COUNT(DISTINCT mac) AS unique_clients,
             AVG(signal_level) AS avg_signal,
             SUM(traffic_down) AS total_down,
             SUM(traffic_up) AS total_up
      FROM omada_client_history
      WHERE seen_at > NOW() - $2::interval
      GROUP BY time_bucket ORDER BY time_bucket
      LIMIT $3
    `, [trunc, interval, limit]);

    // AP status snapshots (from current data)
    const apTimeline = await pool.query(`
      SELECT date_trunc($1, h.seen_at) AS time_bucket,
             COUNT(DISTINCT h.ap_mac) AS active_aps
      FROM omada_client_history h
      WHERE h.seen_at > NOW() - $2::interval AND h.ap_mac IS NOT NULL AND h.ap_mac != ''
      GROUP BY time_bucket ORDER BY time_bucket
      LIMIT $3
    `, [trunc, interval, limit]);

    // Peak hours (group by hour of day)
    const peakHours = await pool.query(`
      SELECT EXTRACT(HOUR FROM seen_at)::int AS hour,
             COUNT(DISTINCT mac) AS avg_clients,
             SUM(traffic_down + traffic_up) AS total_traffic
      FROM omada_client_history
      WHERE seen_at > NOW() - INTERVAL '7 days'
      GROUP BY hour ORDER BY hour
    `);

    res.json({
      clients_over_time: clientsOverTime.rows,
      ap_timeline: apTimeline.rows,
      peak_hours: peakHours.rows,
    });
  } catch (err) {
    logger.error('omadaController.getHistoryStats', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/ap-detail/:mac — full details of one AP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getAPDetail = async (req, res) => {
  try {
    const { mac } = req.params;
    if (!mac) return res.status(400).json({ message: 'MAC required' });

    const { rows: [ap] } = await pool.query('SELECT * FROM omada_aps WHERE mac=$1', [mac]);
    if (!ap) return res.status(404).json({ message: 'AP not found' });

    // Connected clients
    const { rows: connectedClients } = await pool.query(
      'SELECT mac, hostname, ip_address, ssid, signal_level, traffic_down, traffic_up, active, last_seen_at FROM omada_clients WHERE ap_mac=$1 ORDER BY active DESC, signal_level DESC',
      [mac]
    );

    // Client count history for this AP (last 24h)
    const { rows: clientHistory } = await pool.query(`
      SELECT date_trunc('hour', seen_at) AS time_bucket, COUNT(DISTINCT mac) AS client_count
      FROM omada_client_history WHERE ap_mac=$1 AND seen_at > NOW() - INTERVAL '24 hours'
      GROUP BY time_bucket ORDER BY time_bucket
    `, [mac]);

    // SSIDs served
    const { rows: ssids } = await pool.query(
      'SELECT ssid, COUNT(*) AS client_count FROM omada_clients WHERE ap_mac=$1 AND active=true AND ssid IS NOT NULL GROUP BY ssid ORDER BY client_count DESC',
      [mac]
    );

    res.json({ ap, connected_clients: connectedClients, client_history: clientHistory, ssids });
  } catch (err) {
    logger.error('omadaController.getAPDetail', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/alerts — real-time alerts
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getAlerts = async (req, res) => {
  try {
    const alerts = [];

    // Offline APs
    const { rows: offlineAps } = await pool.query(
      "SELECT name, mac, ip_address, last_seen_at FROM omada_aps WHERE status=0 OR status IS NULL"
    );
    for (const ap of offlineAps) {
      alerts.push({ type: 'ap_offline', severity: 'critical', title: `AP Offline: ${ap.name || ap.mac}`, detail: `IP: ${ap.ip_address || '—'}`, mac: ap.mac, time: ap.last_seen_at });
    }

    // High CPU/MEM APs
    const { rows: highResource } = await pool.query(
      "SELECT name, mac, cpu_used, mem_used FROM omada_aps WHERE status=1 AND (cpu_used > 80 OR mem_used > 80)"
    );
    for (const ap of highResource) {
      if (ap.cpu_used > 80) alerts.push({ type: 'high_cpu', severity: 'warning', title: `High CPU: ${ap.name}`, detail: `CPU: ${ap.cpu_used}%`, mac: ap.mac });
      if (ap.mem_used > 80) alerts.push({ type: 'high_mem', severity: 'warning', title: `High Memory: ${ap.name}`, detail: `MEM: ${ap.mem_used}%`, mac: ap.mac });
    }

    // Weak signal clients
    const { rows: weakClients } = await pool.query(
      "SELECT mac, hostname, signal_level, ap_name FROM omada_clients WHERE active=true AND signal_level > 0 AND signal_level < 15"
    );
    for (const c of weakClients) {
      alerts.push({ type: 'weak_signal', severity: 'warning', title: `Weak Signal: ${c.hostname || c.mac}`, detail: `Signal: ${c.signal_level}% on ${c.ap_name || '—'}`, mac: c.mac });
    }

    // Sync failures
    const { rows: [syncCfg] } = await pool.query("SELECT last_sync_at, last_sync_status FROM omada_config WHERE is_active=true LIMIT 1");
    if (syncCfg?.last_sync_status === 'failed') {
      alerts.push({ type: 'sync_failed', severity: 'critical', title: 'Last Sync Failed', detail: `At: ${syncCfg.last_sync_at ? new Date(syncCfg.last_sync_at).toLocaleString() : '—'}` });
    }
    // Stale data (no sync in 30 min)
    if (syncCfg?.last_sync_at && (Date.now() - new Date(syncCfg.last_sync_at).getTime()) > 30 * 60 * 1000) {
      alerts.push({ type: 'stale_data', severity: 'info', title: 'Data May Be Stale', detail: `Last sync: ${new Date(syncCfg.last_sync_at).toLocaleString()}` });
    }

    // Sort: critical first, then warning, then info
    const order = { critical: 0, warning: 1, info: 2 };
    alerts.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));

    res.json({ alerts, total: alerts.length });
  } catch (err) {
    logger.error('omadaController.getAlerts', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/ssid-analytics — per-SSID breakdown
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getSSIDAnalytics = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT ssid,
             COUNT(*) AS total_clients,
             SUM(CASE WHEN active=true THEN 1 ELSE 0 END) AS active_clients,
             AVG(signal_level) AS avg_signal,
             SUM(traffic_down) AS total_down,
             SUM(traffic_up) AS total_up,
             SUM(traffic_down + traffic_up) AS total_traffic
      FROM omada_clients
      WHERE ssid IS NOT NULL AND ssid != ''
      GROUP BY ssid
      ORDER BY total_traffic DESC
    `);
    res.json({ ssids: rows });
  } catch (err) {
    logger.error('omadaController.getSSIDAnalytics', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/health-score — network health 0-100
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getHealthScore = async (req, res) => {
  try {
    const [apsR, clientsR, cfgR] = await Promise.all([
      pool.query('SELECT COUNT(*) total, SUM(CASE WHEN status=1 THEN 1 ELSE 0 END) online, AVG(cpu_used) avg_cpu, AVG(mem_used) avg_mem FROM omada_aps'),
      pool.query('SELECT COUNT(*) total, AVG(CASE WHEN active=true AND signal_level>0 THEN signal_level ELSE NULL END) avg_signal FROM omada_clients'),
      pool.query('SELECT last_sync_status FROM omada_config WHERE is_active=true LIMIT 1'),
    ]);

    const totalAps = +(apsR.rows[0].total || 0);
    const onlineAps = +(apsR.rows[0].online || 0);
    const avgCpu = +(apsR.rows[0].avg_cpu || 0);
    const avgMem = +(apsR.rows[0].avg_mem || 0);
    const avgSignal = +(clientsR.rows[0].avg_signal || 0);
    const syncOk = cfgR.rows[0]?.last_sync_status === 'success';

    // Score components (each 0-100, weighted)
    const apScore =     totalAps > 0 ? (onlineAps / totalAps) * 100 : 0;       // 30%
    const signalScore = Math.min(100, avgSignal * 1.5);                          // 25%
    const cpuScore =    Math.max(0, 100 - avgCpu);                               // 15%
    const memScore =    Math.max(0, 100 - avgMem);                               // 15%
    const syncScore =   syncOk ? 100 : 0;                                        // 15%

    const overall = Math.round(apScore * 0.30 + signalScore * 0.25 + cpuScore * 0.15 + memScore * 0.15 + syncScore * 0.15);

    res.json({
      score: overall,
      breakdown: {
        ap_availability: { score: Math.round(apScore), weight: 30, detail: `${onlineAps}/${totalAps} online` },
        signal_quality:  { score: Math.round(signalScore), weight: 25, detail: `Avg: ${Math.round(avgSignal)}%` },
        cpu_health:      { score: Math.round(cpuScore), weight: 15, detail: `Avg CPU: ${Math.round(avgCpu)}%` },
        memory_health:   { score: Math.round(memScore), weight: 15, detail: `Avg MEM: ${Math.round(avgMem)}%` },
        sync_status:     { score: syncScore, weight: 15, detail: syncOk ? 'OK' : 'Failed' },
      }
    });
  } catch (err) {
    logger.error('omadaController.getHealthScore', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/unknown-devices — WiFi clients not in devices table
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getUnknownDevices = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT c.mac, c.hostname, c.ip_address, c.ssid, c.ap_name, c.signal_level,
             c.traffic_down, c.traffic_up, c.active, c.last_seen_at
      FROM omada_clients c
      LEFT JOIN devices d ON LOWER(REPLACE(c.mac, '-', ':')) = LOWER(d.mac_address)
                          OR LOWER(c.mac) = LOWER(d.mac_address)
      WHERE d.id IS NULL
      ORDER BY c.active DESC, c.last_seen_at DESC
    `);
    res.json({ unknown: rows, total: rows.length });
  } catch (err) {
    logger.error('omadaController.getUnknownDevices', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/roaming/:mac — AP transitions for a client
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getRoaming = async (req, res) => {
  try {
    const { mac } = req.params;
    if (!mac) return res.status(400).json({ message: 'MAC required' });

    // Get AP transitions (when AP changes)
    const { rows } = await pool.query(`
      SELECT ap_mac, ap_name, ssid, signal_level, seen_at,
             LAG(ap_mac) OVER (ORDER BY seen_at) AS prev_ap_mac
      FROM omada_client_history
      WHERE mac = $1
      ORDER BY seen_at DESC
      LIMIT 500
    `, [mac]);

    // Filter to only show transitions (when AP changed)
    const transitions = [];
    for (let i = 0; i < rows.length; i++) {
      if (i === 0 || rows[i].ap_mac !== rows[i].prev_ap_mac) {
        transitions.push({
          ap_mac: rows[i].ap_mac,
          ap_name: rows[i].ap_name,
          ssid: rows[i].ssid,
          signal_level: rows[i].signal_level,
          seen_at: rows[i].seen_at,
          from_ap: rows[i].prev_ap_mac || null,
        });
      }
    }

    res.json({ transitions, total_records: rows.length });
  } catch (err) {
    logger.error('omadaController.getRoaming', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/device-insights — OS, Band, WiFi Standard distribution
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getDeviceInsights = async (req, res) => {
  try {
    const [bandR, osR, wifiR, categoryR] = await Promise.all([
      // Band distribution (2.4GHz vs 5GHz)
      pool.query(`
        SELECT COALESCE(NULLIF(band,''), 'Unknown') AS band, COUNT(*) AS count,
               SUM(CASE WHEN active=true THEN 1 ELSE 0 END) AS active_count
        FROM omada_clients GROUP BY band ORDER BY count DESC
      `),
      // OS distribution
      pool.query(`
        SELECT COALESCE(NULLIF(os,''), 'Unknown') AS os, COUNT(*) AS count,
               SUM(CASE WHEN active=true THEN 1 ELSE 0 END) AS active_count
        FROM omada_clients GROUP BY os ORDER BY count DESC
      `),
      // WiFi standard distribution
      pool.query(`
        SELECT COALESCE(NULLIF(wifi_mode,''), 'Unknown') AS wifi_mode, COUNT(*) AS count,
               SUM(CASE WHEN active=true THEN 1 ELSE 0 END) AS active_count
        FROM omada_clients GROUP BY wifi_mode ORDER BY count DESC
      `),
      // Device category distribution
      pool.query(`
        SELECT COALESCE(NULLIF(device_category,''), 'Unknown') AS category, COUNT(*) AS count,
               SUM(CASE WHEN active=true THEN 1 ELSE 0 END) AS active_count
        FROM omada_clients GROUP BY device_category ORDER BY count DESC
      `),
    ]);

    res.json({
      band_distribution: bandR.rows,
      os_distribution: osR.rows,
      wifi_standard: wifiR.rows,
      device_categories: categoryR.rows,
    });
  } catch (err) {
    logger.error('omadaController.getDeviceInsights', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/compare-aps?macs=mac1,mac2,mac3 — compare APs side by side
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.compareAPs = async (req, res) => {
  try {
    const { macs } = req.query;
    if (!macs) return res.status(400).json({ message: 'macs parameter required (comma-separated)' });

    const macList = macs.split(',').slice(0, 5).map(m => m.trim());
    const placeholders = macList.map((_, i) => `$${i + 1}`).join(',');

    // AP details
    const { rows: aps } = await pool.query(
      `SELECT * FROM omada_aps WHERE mac IN (${placeholders})`, macList
    );

    // Per-AP client stats
    const { rows: clientStats } = await pool.query(`
      SELECT ap_mac,
             COUNT(*) AS total_clients,
             SUM(CASE WHEN active=true THEN 1 ELSE 0 END) AS active_clients,
             AVG(CASE WHEN active=true AND signal_level>0 THEN signal_level ELSE NULL END) AS avg_signal,
             SUM(traffic_down) AS total_down,
             SUM(traffic_up) AS total_up
      FROM omada_clients WHERE ap_mac IN (${placeholders})
      GROUP BY ap_mac
    `, macList);

    // Per-AP band breakdown
    const { rows: bandBreakdown } = await pool.query(`
      SELECT ap_mac, COALESCE(NULLIF(band,''),'Unknown') AS band, COUNT(*) AS count
      FROM omada_clients WHERE ap_mac IN (${placeholders}) AND active=true
      GROUP BY ap_mac, band
    `, macList);

    // 24h client history per AP
    const { rows: history } = await pool.query(`
      SELECT ap_mac, date_trunc('hour', seen_at) AS time_bucket, COUNT(DISTINCT mac) AS client_count
      FROM omada_client_history WHERE ap_mac IN (${placeholders}) AND seen_at > NOW() - INTERVAL '24 hours'
      GROUP BY ap_mac, time_bucket ORDER BY time_bucket
    `, macList);

    // Build comparison object
    const comparison = aps.map(ap => {
      const stats = clientStats.find(s => s.ap_mac === ap.mac) || {};
      const bands = bandBreakdown.filter(b => b.ap_mac === ap.mac);
      const hist = history.filter(h => h.ap_mac === ap.mac);
      return { ...ap, client_stats: stats, band_breakdown: bands, client_history: hist };
    });

    res.json({ comparison });
  } catch (err) {
    logger.error('omadaController.compareAPs', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /omada/export — export data as JSON (frontend converts to Excel/PDF)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.exportData = async (req, res) => {
  try {
    const { type = 'all' } = req.query;
    const result = {};

    if (type === 'all' || type === 'aps') {
      const { rows } = await pool.query('SELECT mac,name,ip_address,model,firmware,status,clients_count,cpu_used,mem_used,channel_2g,channel_5g,tx_power_2g,tx_power_5g,radio_mode_2g,radio_mode_5g,site_name,last_seen_at FROM omada_aps ORDER BY name');
      result.aps = rows;
    }

    if (type === 'all' || type === 'clients') {
      const { rows } = await pool.query('SELECT mac,hostname,ip_address,ssid,ap_name,signal_level,traffic_down,traffic_up,os,device_type,band,wifi_mode,channel,active,site_name,last_seen_at FROM omada_clients ORDER BY active DESC, hostname');
      result.clients = rows;
    }

    if (type === 'all' || type === 'summary') {
      const [apsR, clientsR, healthR] = await Promise.all([
        pool.query('SELECT COUNT(*) total, SUM(CASE WHEN status=1 THEN 1 ELSE 0 END) online FROM omada_aps'),
        pool.query('SELECT COUNT(*) total, SUM(CASE WHEN active=true THEN 1 ELSE 0 END) active, SUM(traffic_down) total_down, SUM(traffic_up) total_up FROM omada_clients'),
        pool.query('SELECT AVG(cpu_used) avg_cpu, AVG(mem_used) avg_mem FROM omada_aps WHERE status=1'),
      ]);
      result.summary = {
        total_aps: +apsR.rows[0].total,
        online_aps: +(apsR.rows[0].online || 0),
        total_clients: +clientsR.rows[0].total,
        active_clients: +(clientsR.rows[0].active || 0),
        total_download: +(clientsR.rows[0].total_down || 0),
        total_upload: +(clientsR.rows[0].total_up || 0),
        avg_cpu: Math.round(+(healthR.rows[0].avg_cpu || 0)),
        avg_mem: Math.round(+(healthR.rows[0].avg_mem || 0)),
        exported_at: new Date().toISOString(),
      };
    }

    res.json(result);
  } catch (err) {
    logger.error('omadaController.exportData', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
};
