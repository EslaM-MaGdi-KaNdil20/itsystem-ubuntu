const https = require('https');

class ProxmoxService {
  constructor(config) {
    this.host = config.host;
    this.port = config.port || 8006;
    this.tokenId = config.token_id || config.tokenId;
    this.tokenSecret = config.token_secret || config.tokenSecret;
    this.nodeName = config.node_name || config.nodeName;
    this.verifySsl = config.verify_ssl || config.verifySsl || false;
  }

  async request(method, path, data = null) {
    return new Promise((resolve, reject) => {
      var contentType = method === 'POST' || method === 'PUT' ? 'application/x-www-form-urlencoded' : 'application/json';
      var bodyStr = null;
      if (data && (method === 'POST' || method === 'PUT')) {
        var parts = [];
        Object.keys(data).forEach(function(k) { parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(data[k])); });
        bodyStr = parts.join('&');
      } else if (data) {
        bodyStr = JSON.stringify(data);
      }

      var headers = {
        'Authorization': 'PVEAPIToken=' + this.tokenId + '=' + this.tokenSecret,
        'Content-Type': contentType,
      };
      if (bodyStr) headers['Content-Length'] = Buffer.byteLength(bodyStr);

      const options = {
        hostname: this.host,
        port: this.port,
        path: '/api2/json' + path,
        method: method,
        headers: headers,
        rejectUnauthorized: this.verifySsl,
        timeout: 15000,
      };

      const req = https.request(options, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          try {
            var parsed = JSON.parse(body);
            if (res.statusCode >= 400) {
              reject(new Error(parsed.errors ? JSON.stringify(parsed.errors) : 'HTTP ' + res.statusCode));
            } else {
              resolve(parsed.data !== undefined ? parsed.data : parsed);
            }
          } catch (e) {
            // Proxmox sometimes returns UPID string (not JSON) for actions
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(body.trim());
            } else {
              reject(new Error('HTTP ' + res.statusCode + ': ' + body.substring(0, 200)));
            }
          }
        });
      });

      req.on('error', reject);
      req.on('timeout', function() { req.destroy(); reject(new Error('Request timeout')); });

      if (bodyStr) req.write(bodyStr);
      req.end();
    });
  }

  async testConnection() {
    try {
      const version = await this.request('GET', '/version');
      return { success: true, version: version.version, release: version.release };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getNodes() {
    return this.request('GET', '/nodes');
  }

  async getNodeStatus(node) {
    return this.request('GET', '/nodes/' + node + '/status');
  }

  async getVMs(node) {
    return this.request('GET', '/nodes/' + node + '/qemu');
  }

  async getVMStatus(node, vmid) {
    return this.request('GET', '/nodes/' + node + '/qemu/' + vmid + '/status/current');
  }

  async vmAction(node, vmid, action) {
    return this.request('POST', '/nodes/' + node + '/qemu/' + vmid + '/status/' + action);
  }

  async getContainers(node) {
    return this.request('GET', '/nodes/' + node + '/lxc');
  }

  async getContainerStatus(node, vmid) {
    return this.request('GET', '/nodes/' + node + '/lxc/' + vmid + '/status/current');
  }

  async containerAction(node, vmid, action) {
    return this.request('POST', '/nodes/' + node + '/lxc/' + vmid + '/status/' + action);
  }

  async getStorage(node) {
    return this.request('GET', '/nodes/' + node + '/storage');
  }

  async getStorageContent(node, storage) {
    return this.request('GET', '/nodes/' + node + '/storage/' + storage + '/content');
  }

  async getBackups(node, storage) {
    try {
      const content = await this.getStorageContent(node, storage || 'local');
      return (content || []).filter(item => item.content === 'backup');
    } catch (e) { return []; }
  }

  // Get live health stats for a single VM or container
  async getGuestHealthStats(node, vmid, type) {
    try {
      var path = type === 'lxc'
        ? '/nodes/' + node + '/lxc/' + vmid + '/status/current'
        : '/nodes/' + node + '/qemu/' + vmid + '/status/current';
      var status = await this.request('GET', path);
      if (!status) return null;

      var cpuPercent = status.cpu != null ? parseFloat((status.cpu * 100).toFixed(2)) : null;
      var ramTotal = status.maxmem ? parseFloat((status.maxmem / 1073741824).toFixed(2)) : null;
      var ramUsed  = status.mem   ? parseFloat((status.mem   / 1073741824).toFixed(2)) : null;
      var ramPct   = ramTotal && ramUsed ? parseFloat(((ramUsed / ramTotal) * 100).toFixed(1)) : null;
      var diskTotal = status.maxdisk ? parseFloat((status.maxdisk / 1073741824).toFixed(2)) : null;
      var diskUsed  = status.disk    ? parseFloat((status.disk    / 1073741824).toFixed(2)) : null;
      var diskPct   = diskTotal && diskUsed ? parseFloat(((diskUsed / diskTotal) * 100).toFixed(1)) : null;

      return {
        cpu_percent: cpuPercent,
        ram_total_gb: ramTotal,
        ram_used_gb: ramUsed,
        ram_percent: ramPct,
        disk_total_gb: diskTotal,
        disk_used_gb: diskUsed,
        disk_percent: diskPct,
        uptime_seconds: status.uptime || null,
        vmstatus: status.status,
        source: 'proxmox'
      };
    } catch (e) { return null; }
  }

  async getNodeDisks(node) {
    try {
      return await this.request('GET', '/nodes/' + node + '/disks/list');
    } catch (e) { return []; }
  }

  async getDiskSmart(node, disk) {
    try {
      return await this.request('GET', '/nodes/' + node + '/disks/smart?disk=' + encodeURIComponent(disk));
    } catch (e) { return null; }
  }

  async getTasks(node, limit) {
    return this.request('GET', '/nodes/' + node + '/tasks?limit=' + (limit || 50));
  }

  async getClusterResources(type) {
    var path = type ? '/cluster/resources?type=' + type : '/cluster/resources';
    return this.request('GET', path);
  }

  async getNodeRRD(node, timeframe) {
    return this.request('GET', '/nodes/' + node + '/rrddata?timeframe=' + (timeframe || 'hour'));
  }

  async getAllGuests() {
    var nodes = await this.getNodes();
    var allGuests = [];
    await Promise.all((nodes || []).map(async function(n) {
      var results = await Promise.all([
        this.getVMs(n.node).catch(function() { return []; }),
        this.getContainers(n.node).catch(function() { return []; }),
      ]);
      var vmList = (Array.isArray(results[0]) ? results[0] : []).map(function(vm) { return Object.assign({}, vm, { type: 'qemu', node: n.node }); });
      var ctList = (Array.isArray(results[1]) ? results[1] : []).map(function(ct) { return Object.assign({}, ct, { type: 'lxc', node: n.node }); });
      allGuests.push.apply(allGuests, vmList.concat(ctList));
    }.bind(this)));
    return allGuests;
  }

  async getDashboardData(node) {
    var nodeName = node || this.nodeName;
    var nodes = await this.getNodes();
    var availableNodes = (nodes || []).map(function(n) { return n.node; });
    var targetNode = nodeName || availableNodes[0];

    if (!targetNode) throw new Error('No nodes found');

    var results = await Promise.all([
      this.getNodeStatus(targetNode).catch(function() { return null; }),
      this.getVMs(targetNode).catch(function() { return []; }),
      this.getContainers(targetNode).catch(function() { return []; }),
      this.getStorage(targetNode).catch(function() { return []; }),
    ]);

    var nodeStatus = results[0];
    var vms = results[1];
    var containers = results[2];
    var storage = results[3];

    var vmList = (Array.isArray(vms) ? vms : []).map(function(vm) { return Object.assign({}, vm, { type: 'qemu' }); });
    var ctList = (Array.isArray(containers) ? containers : []).map(function(ct) { return Object.assign({}, ct, { type: 'lxc' }); });
    var allGuests = vmList.concat(ctList);

    var running = allGuests.filter(function(g) { return g.status === 'running'; }).length;
    var stopped = allGuests.filter(function(g) { return g.status === 'stopped'; }).length;

    var storageFormatted = (Array.isArray(storage) ? storage : []).map(function(s) {
      return {
        storage: s.storage,
        type: s.type,
        used: s.used || 0,
        total: s.total || 0,
        available: s.avail || 0,
        percentage: s.total ? ((s.used / s.total) * 100).toFixed(1) : 0,
        active: s.active === 1,
        content: s.content,
      };
    });

    return {
      node: {
        name: targetNode,
        status: nodeStatus ? 'online' : 'offline',
        uptime: nodeStatus ? nodeStatus.uptime : null,
        cpu: {
          usage: nodeStatus ? nodeStatus.cpu : null,
          cores: nodeStatus && nodeStatus.cpuinfo ? (nodeStatus.cpuinfo.cores || nodeStatus.cpuinfo.cpus) : null,
          model: nodeStatus && nodeStatus.cpuinfo ? nodeStatus.cpuinfo.model : null,
        },
        memory: {
          total: nodeStatus && nodeStatus.memory ? nodeStatus.memory.total : null,
          used: nodeStatus && nodeStatus.memory ? nodeStatus.memory.used : null,
          free: nodeStatus && nodeStatus.memory ? nodeStatus.memory.free : null,
          percentage: nodeStatus && nodeStatus.memory && nodeStatus.memory.total
            ? ((nodeStatus.memory.used / nodeStatus.memory.total) * 100).toFixed(1) : 0,
        },
        disk: {
          total: nodeStatus && nodeStatus.rootfs ? nodeStatus.rootfs.total : null,
          used: nodeStatus && nodeStatus.rootfs ? nodeStatus.rootfs.used : null,
          free: nodeStatus && nodeStatus.rootfs ? nodeStatus.rootfs.free : null,
          percentage: nodeStatus && nodeStatus.rootfs && nodeStatus.rootfs.total
            ? ((nodeStatus.rootfs.used / nodeStatus.rootfs.total) * 100).toFixed(1) : 0,
        },
      },
      guests: allGuests,
      storage: storageFormatted,
      summary: {
        total: allGuests.length,
        vms: (Array.isArray(vms) ? vms : []).length,
        containers: (Array.isArray(containers) ? containers : []).length,
        running: running,
        stopped: stopped,
      },
      availableNodes: availableNodes,
    };
  }
}

module.exports = ProxmoxService;
