const http = require('http');
const https = require('https');
const crypto = require('crypto');

/**
 * Hikvision ISAPI polling service
 * Supports Digest Auth (Hikvision default) with Basic Auth fallback
 */
class NVRService {
  constructor(config) {
    this.ip = config.ip;
    this.port = config.port || 80;
    this.username = config.username;
    this.password = config.password;
    this.useHttps = config.port === 443;
    this.timeout = 10000;
  }

  // ── Digest Auth computation ───────────────────────────────────────────────
  _digestAuth(method, path, wwwAuth) {
    const realm   = (wwwAuth.match(/realm="([^"]*)"/) || [])[1] || '';
    const nonce   = (wwwAuth.match(/nonce="([^"]*)"/) || [])[1] || '';
    const qop     = (wwwAuth.match(/qop="?([^",\s]*)"?/) || [])[1] || '';
    const opaque  = (wwwAuth.match(/opaque="([^"]*)"/) || [])[1] || '';
    const nc      = '00000001';
    const cnonce  = crypto.randomBytes(8).toString('hex');

    const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
    const ha1 = md5(`${this.username}:${realm}:${this.password}`);
    const ha2 = md5(`${method}:${path}`);

    let response;
    if (qop === 'auth' || qop === 'auth-int') {
      response = md5(`${ha1}:${nonce}:${nc}:${cnonce}:${qop}:${ha2}`);
    } else {
      response = md5(`${ha1}:${nonce}:${ha2}`);
    }

    let header = `Digest username="${this.username}", realm="${realm}", nonce="${nonce}", uri="${path}", response="${response}"`;
    if (qop) header += `, qop=${qop}, nc=${nc}, cnonce="${cnonce}"`;
    if (opaque) header += `, opaque="${opaque}"`;
    return header;
  }

  // ── Raw HTTP request (single attempt) ────────────────────────────────────
  _rawRequest(path, authHeader) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: this.ip,
        port: this.port,
        path,
        method: 'GET',
        headers: {
          Authorization: authHeader,
          Accept: 'application/json,application/xml,*/*',
        },
        timeout: this.timeout,
        rejectUnauthorized: false,
      };

      const lib = this.useHttps ? https : http;
      const req = lib.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
      });

      req.on('timeout', () => { req.destroy(); reject(new Error('TIMEOUT')); });
      req.on('error', (e) => {
        if (e.code === 'ECONNRESET') {
          reject(new Error('ECONNRESET — تأكد أن البورت المستخدم هو بورت الـ Web/ISAPI (افتراضي 80) وليس بورت IVMS/SDK (8000)'));
        } else if (e.code === 'ECONNREFUSED') {
          reject(new Error(`ECONNREFUSED — لا يوجد خدمة على ${this.ip}:${this.port}`));
        } else if (e.code === 'EHOSTUNREACH' || e.code === 'ENETUNREACH') {
          reject(new Error(`الجهاز غير متاح على الشبكة (${this.ip})`));
        } else {
          reject(e);
        }
      });
      req.end();
    });
  }

  // ── Main request: tries Digest first, falls back to Basic ─────────────────
  async _request(path) {
    // Step 1: probe with no auth to get 401 + WWW-Authenticate
    const probe = await this._rawRequest(path, '');

    if (probe.status === 200) {
      // No auth needed (unlikely but possible)
      return probe.body;
    }

    if (probe.status === 401) {
      const wwwAuth = probe.headers['www-authenticate'] || '';

      if (wwwAuth.toLowerCase().startsWith('digest')) {
        // Step 2a: Digest Auth
        const digestHeader = this._digestAuth('GET', path, wwwAuth);
        const res = await this._rawRequest(path, digestHeader);
        if (res.status === 401) throw new Error('UNAUTHORIZED — كلمة المرور أو اسم المستخدم خاطئ');
        if (res.status >= 400) throw new Error(`HTTP_${res.status}`);
        return res.body;
      } else {
        // Step 2b: Basic Auth fallback
        const basicHeader = 'Basic ' + Buffer.from(`${this.username}:${this.password}`).toString('base64');
        const res = await this._rawRequest(path, basicHeader);
        if (res.status === 401) throw new Error('UNAUTHORIZED — كلمة المرور أو اسم المستخدم خاطئ');
        if (res.status >= 400) throw new Error(`HTTP_${res.status}`);
        return res.body;
      }
    }

    if (probe.status >= 400) throw new Error(`HTTP_${probe.status}`);
    return probe.body;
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

  // Get HDD status — tries multiple ISAPI endpoints (model-dependent)
  async getHDDStatus() {
    let data = null;
    const endpoints = [
      '/ISAPI/System/Storage/hdd',
      '/ISAPI/ContentMgmt/Storage',
      '/ISAPI/System/Storage',
    ];
    let lastErr = null;
    for (const ep of endpoints) {
      try {
        data = await this._request(ep);
        if (data && data.includes('<hdd')) break; // got useful data
      } catch (e) {
        lastErr = e;
      }
    }
    if (!data) throw lastErr || new Error('HDD endpoint not found');

    const hddBlocks = this._xmlAll(data, 'hdd');
    if (!hddBlocks.length) {
      // Some models wrap in <HddList> with individual hdd tags at root level
      throw new Error(`HDD XML empty — raw snippet: ${data.slice(0, 200)}`);
    }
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
  // Get recording status per channel — /ISAPI/ContentMgmt/record/tracks
  async getRecordingStatus() {
    try {
      const data = await this._request('/ISAPI/ContentMgmt/record/tracks');
      // Parse <TrackList> → <Track> blocks
      const tracks = this._xmlAll(data, 'Track');
      if (!tracks.length) return {};
      const map = {};
      for (const track of tracks) {
        const id = this._xml(track, 'id');         // e.g. "101", "201"
        const enable = this._xml(track, 'Enable') || this._xml(track, 'enable');
        // channel id = floor(trackId / 100)
        const channelId = id ? String(Math.floor(parseInt(id) / 100)) : null;
        if (channelId) {
          map[channelId] = (enable || '').toLowerCase() === 'true';
        }
      }
      return map; // { '1': true, '2': false, ... }
    } catch {
      return {}; // endpoint may not exist on all models
    }
  }
}

module.exports = NVRService;
