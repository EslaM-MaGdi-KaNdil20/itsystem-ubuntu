const pool = require('../config/database');
const ProxmoxService = require('../services/proxmoxService');
const { encrypt, decrypt } = require('../utils/encryption');

async function getActiveConfig() {
  var result = await pool.query('SELECT * FROM proxmox_config WHERE is_active = true ORDER BY id LIMIT 1');
  var config = result.rows[0] || null;
  if (config && config.token_secret) {
    config.token_secret = decrypt(config.token_secret);
  }
  return config;
}

function getProxmoxInstance(config) {
  return new ProxmoxService(config);
}

exports.getConfig = async (req, res) => {
  try {
    var result = await pool.query('SELECT id, label, host, port, token_id, node_name, verify_ssl, is_active, created_at FROM proxmox_config ORDER BY id');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.saveConfig = async (req, res) => {
  try {
    var b = req.body;
    if (!b.host || !b.token_id || !b.token_secret) return res.status(400).json({ error: 'Host, Token ID and Token Secret are required' });
    await pool.query('UPDATE proxmox_config SET is_active = false');
    var result = await pool.query(
      'INSERT INTO proxmox_config (label, host, port, token_id, token_secret, node_name, verify_ssl, is_active, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7, true, $8) RETURNING id',
      [b.label || 'Proxmox Server', b.host, b.port || 8006, b.token_id, encrypt(b.token_secret), b.node_name || null, b.verify_ssl || false, req.user.id]
    );
    res.json({ success: true, id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateConfig = async (req, res) => {
  try {
    var id = req.params.id;
    var b = req.body;
    var fields = [];
    var values = [];
    var idx = 1;

    if (b.label !== undefined) { fields.push('label = $' + idx++); values.push(b.label); }
    if (b.host) { fields.push('host = $' + idx++); values.push(b.host); }
    if (b.port) { fields.push('port = $' + idx++); values.push(b.port); }
    if (b.token_id) { fields.push('token_id = $' + idx++); values.push(b.token_id); }
    if (b.token_secret) { fields.push('token_secret = $' + idx++); values.push(encrypt(b.token_secret)); }
    if (b.node_name !== undefined) { fields.push('node_name = $' + idx++); values.push(b.node_name || null); }
    if (b.verify_ssl !== undefined) { fields.push('verify_ssl = $' + idx++); values.push(b.verify_ssl); }
    fields.push('updated_at = NOW()');

    values.push(id);
    await pool.query('UPDATE proxmox_config SET ' + fields.join(', ') + ' WHERE id = $' + idx, values);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteConfig = async (req, res) => {
  try {
    await pool.query('DELETE FROM proxmox_config WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.testConnection = async (req, res) => {
  try {
    var b = req.body;
    var svc = new ProxmoxService({ host: b.host, port: b.port, token_id: b.token_id, token_secret: b.token_secret, verify_ssl: b.verify_ssl });
    var result = await svc.testConnection();
    res.json(result);
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var data = await svc.getDashboardData(req.query.node);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getNodes = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var nodes = await svc.getNodes();
    res.json(nodes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllGuests = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var guests = await svc.getAllGuests();
    res.json({ guests });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getVMs = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var node = req.query.node || config.node_name;
    var nodes = await svc.getNodes();
    var targetNode = node || nodes[0].node;
    var vms = await svc.getVMs(targetNode);
    res.json(vms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.vmAction = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var vmid = req.params.vmid;
    var action = req.params.action;
    var node = req.body.node || config.node_name;
    var nodes = await svc.getNodes();
    var targetNode = node || nodes[0].node;
    var result = await svc.vmAction(targetNode, vmid, action);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getContainers = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var node = req.query.node || config.node_name;
    var nodes = await svc.getNodes();
    var targetNode = node || nodes[0].node;
    var containers = await svc.getContainers(targetNode);
    res.json(containers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.containerAction = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var vmid = req.params.vmid;
    var action = req.params.action;
    var node = req.body.node || config.node_name;
    var nodes = await svc.getNodes();
    var targetNode = node || nodes[0].node;
    var result = await svc.containerAction(targetNode, vmid, action);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getStorage = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var node = req.query.node || config.node_name;
    var nodes = await svc.getNodes();
    var targetNode = node || nodes[0].node;
    var storage = await svc.getStorage(targetNode);
    res.json(storage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getBackups = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var vmid = req.query.vmid ? parseInt(req.query.vmid) : null;
    var nodes = await svc.getNodes();

    var allBackups = [];
    var seenVolids = new Set();

    for (var ni = 0; ni < nodes.length; ni++) {
      var nodeName = nodes[ni].node;
      var storages = await svc.getStorage(nodeName).catch(function() { return []; });
      var backupStorages = storages.filter(function(s) { return s.content && s.content.includes('backup'); });
      for (var i = 0; i < backupStorages.length; i++) {
        var bk = await svc.getBackups(nodeName, backupStorages[i].storage).catch(function() { return []; });
        bk = bk.map(function(b) { return Object.assign({}, b, { storage_name: backupStorages[i].storage, source_node: nodeName }); });
        // deduplicate by volid
        bk.forEach(function(b) {
          if (!seenVolids.has(b.volid)) {
            seenVolids.add(b.volid);
            allBackups.push(b);
          }
        });
      }
    }

    if (vmid) {
      allBackups = allBackups.filter(function(b) { return parseInt(b.vmid) === vmid; });
    }

    allBackups.sort(function(a, b) { return (b.ctime || 0) - (a.ctime || 0); });

    res.json(allBackups);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getTasks = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var node = req.query.node || config.node_name;
    var nodes = await svc.getNodes();
    var targetNode = node || nodes[0].node;
    var tasks = await svc.getTasks(targetNode);
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getResources = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(404).json({ error: 'No active Proxmox configuration found' });
    var svc = getProxmoxInstance(config);
    var resources = await svc.getClusterResources(req.query.type);
    res.json(resources);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAlerts = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.json([]);
    var result = await pool.query(
      'SELECT * FROM proxmox_alerts WHERE config_id = $1 ORDER BY created_at DESC LIMIT 50',
      [config.id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.markAlertRead = async (req, res) => {
  try {
    await pool.query('UPDATE proxmox_alerts SET is_read = true WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.resolveAlert = async (req, res) => {
  try {
    await pool.query('UPDATE proxmox_alerts SET resolved_at = NOW() WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.resolveAllAlerts = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.json({ success: true });
    await pool.query('UPDATE proxmox_alerts SET resolved_at = NOW() WHERE config_id = $1 AND resolved_at IS NULL', [config.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteOldAlerts = async (req, res) => {
  try {
    var result = await pool.query("DELETE FROM proxmox_alerts WHERE created_at < NOW() - INTERVAL '30 days'");
    res.json({ deleted: result.rowCount });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAlertStats = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.json({ total: 0, unread: 0, critical: 0, warning: 0 });
    var result = await pool.query(
      `SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE is_read = false AND resolved_at IS NULL) as unread,
        COUNT(*) FILTER (WHERE severity = 'critical' AND resolved_at IS NULL) as critical,
        COUNT(*) FILTER (WHERE severity = 'warning' AND resolved_at IS NULL) as warning
      FROM proxmox_alerts WHERE config_id = $1`, [config.id]
    );
    var stats = result.rows[0];
    res.json({ total: parseInt(stats.total), unread: parseInt(stats.unread), critical: parseInt(stats.critical), warning: parseInt(stats.warning) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getThresholds = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.json([]);
    var result = await pool.query('SELECT * FROM proxmox_thresholds WHERE config_id = $1', [config.id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.saveThresholds = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(400).json({ error: 'No active config' });
    var { metrics } = req.body;
    if (!metrics || !Array.isArray(metrics)) return res.status(400).json({ error: 'Invalid metrics' });
    await pool.query('DELETE FROM proxmox_thresholds WHERE config_id = $1', [config.id]);
    for (var m of metrics) {
      await pool.query(
        'INSERT INTO proxmox_thresholds (config_id, metric, warning_threshold, critical_threshold, enabled) VALUES ($1, $2, $3, $4, $5)',
        [config.id, m.metric, m.warning, m.critical, m.enabled]
      );
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ── Disk Health ───────────────────────────────────────────────────────────────
exports.getDisks = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.json([]);
    var svc = getProxmoxInstance(config);
    var nodes = await svc.getNodes();
    var nodeList = (nodes || []).map(function(n) { return n.node; });
    if (!nodeList.length) return res.json([]);

    var allDisks = [];
    await Promise.all(nodeList.map(async function(nodeName) {
      var disks = await svc.getNodeDisks(nodeName);
      (Array.isArray(disks) ? disks : []).forEach(function(d) {
        allDisks.push(Object.assign({}, d, { node: nodeName }));
      });
    }));
    res.json(allDisks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getDiskSmart = async (req, res) => {
  try {
    var config = await getActiveConfig();
    if (!config) return res.status(400).json({ error: 'No active config' });
    var { node, disk } = req.query;
    if (!node || !disk) return res.status(400).json({ error: 'node and disk params required' });
    var svc = getProxmoxInstance(config);
    var smart = await svc.getDiskSmart(node, disk);
    if (!smart) return res.status(404).json({ error: 'SMART data not available' });
    res.json(smart);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
