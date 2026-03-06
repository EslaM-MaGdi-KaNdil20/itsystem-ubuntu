const ldap = require('ldapjs');

// ─── Helper: create LDAP client ───
function createClient(config) {
  const url = config.use_ssl
    ? `ldaps://${config.server_url.replace(/^ldaps?:\/\//, '')}:${config.port || 636}`
    : `ldap://${config.server_url.replace(/^ldaps?:\/\//, '')}:${config.port || 389}`;

  const client = ldap.createClient({
    url,
    reconnect: false,
    connectTimeout: 10000,
    tlsOptions: { rejectUnauthorized: false }
  });

  return client;
}

// ─── Helper: bind to AD ───
function bindClient(client, dn, password) {
  return new Promise((resolve, reject) => {
    client.bind(dn, password, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

// ─── Helper: search AD ───
function searchAD(client, baseDN, filter, attributes) {
  return new Promise((resolve, reject) => {
    const results = [];
    const opts = {
      filter,
      scope: 'sub',
      attributes: attributes || [
        'objectGUID', 'sAMAccountName', 'userPrincipalName',
        'displayName', 'givenName', 'sn', 'mail', 'telephoneNumber',
        'mobile', 'title', 'department', 'company', 'physicalDeliveryOfficeName',
        'manager', 'distinguishedName', 'memberOf', 'userAccountControl',
        'whenCreated', 'whenChanged', 'lastLogon'
      ],
      paged: { pageSize: 500 }
    };

    client.search(baseDN, opts, (err, res) => {
      if (err) return reject(err);

      res.on('searchEntry', (entry) => {
        const obj = {};
        if (entry.pojo && entry.pojo.attributes) {
          entry.pojo.attributes.forEach(attr => {
            if (attr.values && attr.values.length === 1) {
              obj[attr.type] = attr.values[0];
            } else if (attr.values && attr.values.length > 1) {
              obj[attr.type] = attr.values;
            }
          });
        }
        results.push(obj);
      });

      res.on('error', (err) => {
        // Size limit exceeded is okay — we got partial results
        if (err.name === 'SizeLimitExceededError') resolve(results);
        else reject(err);
      });

      res.on('end', () => resolve(results));
    });
  });
}

// ─── Helper: parse objectGUID buffer to string ───
function parseGUID(raw) {
  if (!raw) return null;
  
  function hexToGUID(hex) {
    if (hex.length !== 32) return null;
    return [
      hex.substring(6, 8) + hex.substring(4, 6) + hex.substring(2, 4) + hex.substring(0, 2),
      hex.substring(10, 12) + hex.substring(8, 10),
      hex.substring(14, 16) + hex.substring(12, 14),
      hex.substring(16, 20),
      hex.substring(20, 32)
    ].join('-').toLowerCase();
  }

  if (Buffer.isBuffer(raw)) {
    if (raw.length === 16) return hexToGUID(raw.toString('hex'));
    return raw.toString('hex');
  }

  if (typeof raw === 'string') {
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)) {
      return raw.toLowerCase();
    }

    let buf;
    if (raw.length <= 24 && raw.length > 0) {
      try {
        const b64buf = Buffer.from(raw, 'base64');
        if (b64buf.length === 16) buf = b64buf;
      } catch (e) { /* fall through */ }
    }

    if (!buf) {
      const bytes = [];
      for (let i = 0; i < raw.length; i++) {
        const code = raw.charCodeAt(i);
        if (code <= 0xFF) {
          bytes.push(code);
        } else {
          break;
        }
      }
      if (bytes.length === 16) buf = Buffer.from(bytes);
    }

    if (buf && buf.length === 16) return hexToGUID(buf.toString('hex'));
    return raw;
  }
  return String(raw);
}

// ─── Helper: check if AD account is enabled ───
function isAccountEnabled(uac) {
  if (!uac) return true;
  const value = parseInt(uac, 10);
  return !(value & 0x0002); // ACCOUNTDISABLE flag
}

// ─── Helper: parse AD date ───
function parseADDate(val) {
  if (!val) return null;
  if (typeof val === 'string' && val.includes('.0Z')) {
    const y = val.substring(0, 4);
    const m = val.substring(4, 6);
    const d = val.substring(6, 8);
    const h = val.substring(8, 10);
    const min = val.substring(10, 12);
    const s = val.substring(12, 14);
    return new Date(`${y}-${m}-${d}T${h}:${min}:${s}Z`);
  }
  const num = parseInt(val, 10);
  if (num > 100000000000000) {
    const ms = (num / 10000) - 11644473600000;
    return new Date(ms);
  }
  return null;
}

module.exports = { createClient, bindClient, searchAD, parseGUID, isAccountEnabled, parseADDate };
