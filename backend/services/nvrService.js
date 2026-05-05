const http = require('http');
const https = require('https');

/**
 * Hikvision ISAPI polling service
 * Supports Basic Auth over HTTP/HTTPS
 */
class NVRService {
  constructor(config) {
    this.ip = config.ip;
    this.port = config.port || 80;
    this.username = config.username;
    this.password = config.password;
    this.useHttps = config.port === 443;
    this.timeout = 8000;
  }

  _auth() {
    return 'Basic ' + Buffer.from(`${this.username}:${this.password}`).toString('base64');
  }

  _request(path) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: this.ip,
        port: this.port,
        path,
        method: 'GET',
        headers: {
          Authorization: this._auth(),
          Accept: 'application/json,application/xml',
        },
        timeout: this.timeout,
        rejectUnauthorized: false,
      };

      const lib = this.useHttps ? https : http;
      const req = lib.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode === 401) return reject(new Error('UNAUTHORIZED'));
          if (res.statusCode >= 400) return reject(new Error(`HTTP_${res.statusCode}`));
          resolve(data);
        });
      });

      req.on('timeout', () => { req.destroy(); reject(new Error('TIMEOUT')); });
      req.on('error', (e) => reject(e));
      req.end();
    });
  }

  // Parse XML simple key extraction
  _xml(text, tag) {
    const m = text.match(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, 'i'));
    return m ? m[1].trim() : null;
  }

  _xmlAll(text, tag) {
    const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'gi');
    const results = [];
    let m;
    while ((m = re.exec(text)) !== null) results.push(m[1]);
    return results;
  }

  // Test connectivity
  async ping() {
    try {
      await this._request('/ISAPI/System/deviceInfo');
      return true;
    } catch {
      return false;
    }
  }

  // Get NVR device info
  async getDeviceInfo() {
    const data = await this._request('/ISAPI/System/deviceInfo');
    return {
      model: this._xml(data, 'model'),
      serialNumber: this._xml(data, 'serialNumber'),
      firmwareVersion: this._xml(data, 'firmwareVersion'),
      deviceName: this._xml(data, 'deviceName'),
    };
  }

  // Get all camera channels status
  async getChannels() {
    const data = await this._request('/ISAPI/ContentMgmt/InputProxy/channels/status');
    const channelBlocks = this._xmlAll(data, 'InputProxyChannelStatus');
    return channelBlocks.map((block) => {
      const id = this._xml(block, 'id');
      const online = this._xml(block, 'online');
      const ipAddr = this._xml(block, 'ipAddress') || this._xml(block, 'ip');
      return {
        channel_id: id || '',
        is_online: online === 'true' || online === '1',
        ip_address: ipAddr || null,
        status: (online === 'true' || online === '1') ? 'online' : 'offline',
      };
    });
  }

  // Get camera channel names from config
  async getChannelNames() {
    try {
      const data = await this._request('/ISAPI/ContentMgmt/InputProxy/channels');
      const channelBlocks = this._xmlAll(data, 'InputProxyChannel');
      const names = {};
      channelBlocks.forEach((block) => {
        const id = this._xml(block, 'id');
        const name = this._xml(block, 'name') || this._xml(block, 'Name');
        const manufacturer = this._xml(block, 'manufacturer');
        const model = this._xml(block, 'model');
        const mac = this._xml(block, 'macAddress') || this._xml(block, 'MAC');
        if (id) names[id] = { name, manufacturer, model, mac };
      });
      return names;
    } catch {
      return {};
    }
  }

  // Get HDD status
  async getHDDStatus() {
    const data = await this._request('/ISAPI/System/Storage/hdd');
    const hddBlocks = this._xmlAll(data, 'hdd');
    return hddBlocks.map((block) => {
      const id = this._xml(block, 'id');
      const name = this._xml(block, 'hddName') || this._xml(block, 'name') || `HDD-${id}`;
      const status = this._xml(block, 'status');
      const capacity = parseFloat(this._xml(block, 'capacity') || 0);
      const freeSpace = parseFloat(this._xml(block, 'freeSpace') || 0);
      const type = this._xml(block, 'property') || this._xml(block, 'type');

      const isHealthy = status && !['error', 'unformatted', 'full', 'abnormal'].includes(status.toLowerCase());

      return {
        hdd_id: id || '1',
        name,
        status: status || 'unknown',
        capacity_gb: capacity > 0 ? (capacity / 1024).toFixed(2) : null,
        free_space_gb: freeSpace > 0 ? (freeSpace / 1024).toFixed(2) : null,
        type: type || null,
        is_healthy: !!isHealthy,
      };
    });
  }
}

module.exports = NVRService;
