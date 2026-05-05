const pool = require('../config/database');
const NVRService = require('../services/nvrService');
const { encrypt, decrypt } = require('../utils/encryption');

// ── Helpers ──────────────────────────────────────────────────────────────────
const makeService = (nvr) =>
  new NVRService({
    ip: nvr.ip,
    port: nvr.port,
    username: nvr.username,
    password: decrypt(nvr.password),
  });

// ── CRUD ──────────────────────────────────────────────────────────────────────

exports.listDevices = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, ip, port, username, brand, location, enabled, status, last_poll, created_at
       FROM nvr_devices ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.addDevice = async (req, res) => {
  try {
    const { name, ip, port, username, password, brand, location, enabled } = req.body;
    if (!name || !ip || !username || !password)
      return res.status(400).json({ error: 'name, ip, username, password مطلوبين' });

    const enc = encrypt(password);
    const { rows } = await pool.query(
      `INSERT INTO nvr_devices (name, ip, port, username, password, brand, location, enabled)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id, name, ip, port, username, brand, location, enabled, status`,
      [name, ip, port || 80, username, enc, brand || 'Hikvision', location || null, enabled !== false]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateDevice = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, ip, port, username, password, brand, location, enabled } = req.body;

    let encPass = null;
    if (password) encPass = encrypt(password);

    const { rows } = await pool.query(
      `UPDATE nvr_devices SET
         name     = COALESCE($1, name),
         ip       = COALESCE($2, ip),
         port     = COALESCE($3, port),
         username = COALESCE($4, username),
         password = COALESCE($5, password),
         brand    = COALESCE($6, brand),
         location = COALESCE($7, location),
         enabled  = COALESCE($8, enabled),
         updated_at = NOW()
       WHERE id = $9
       RETURNING id, name, ip, port, username, brand, location, enabled, status`,
      [name, ip, port, username, encPass, brand, location, enabled, id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteDevice = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM nvr_devices WHERE id=$1', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── Live Status ───────────────────────────────────────────────────────────────

exports.getLiveStatus = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM nvr_devices WHERE id=$1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });

    const nvr = rows[0];
    const svc = makeService(nvr);

    let deviceInfo = null, channels = [], channelNames = {}, hdds = [];
    let online = false, hddError = null;

    try {
      deviceInfo = await svc.getDeviceInfo();
      online = true;
    } catch (e) {
      return res.json({ id: nvr.id, name: nvr.name, ip: nvr.ip, online: false, error: e.message });
    }

    try { channels = await svc.getChannels(); } catch {}
    try { channelNames = await svc.getChannelNames(); } catch {}
    try { hdds = await svc.getHDDStatus(); } catch (e) { hddError = e.message; }

    // Merge names into channels
    channels = channels.map((ch) => ({
      ...ch,
      name: channelNames[ch.channel_id]?.name || `Camera ${ch.channel_id}`,
      manufacturer: channelNames[ch.channel_id]?.manufacturer,
      model: channelNames[ch.channel_id]?.model,
      mac_address: channelNames[ch.channel_id]?.mac,
    }));

    res.json({ id: nvr.id, name: nvr.name, ip: nvr.ip, online, deviceInfo, channels, hdds, hddError });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getChannels = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM nvr_channels WHERE nvr_id=$1 ORDER BY channel_id::int',
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getHDDs = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM nvr_hdd_status WHERE nvr_id=$1 ORDER BY hdd_id', [req.params.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getRecordingStatus = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM nvr_devices WHERE id=$1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Device not found' });
    const svc = makeService(rows[0]);
    const recording = await svc.getRecordingStatus();
    res.json(recording); // { '1': true, '2': false, ... }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAlerts = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.*, d.name AS nvr_name FROM nvr_alerts a
       JOIN nvr_devices d ON d.id=a.nvr_id
       ORDER BY a.created_at DESC LIMIT 200`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.resolveAlert = async (req, res) => {
  try {
    await pool.query(
      'UPDATE nvr_alerts SET resolved=true, resolved_at=NOW() WHERE id=$1',
      [req.params.alertId]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
