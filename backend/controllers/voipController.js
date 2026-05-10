const pool = require('../config/database');
const https = require('https');
const http = require('http');
const crypto = require('crypto');
const { encrypt, decrypt } = require('../utils/encryption');
const logger = require('../utils/logger');

// ───────────── Grandstream UCM API helper ─────────────
let ucmCookie = null;
let ucmCookieTimer = null;  // auto-refresh every 8 min
let ucmConfig  = null;      // kept for cookie refresh

// UCM New API: POST /api  — body: {"request": {..., "cookie": ucmCookie}}
function callUcmApi(config, params) {
  return new Promise((resolve, reject) => {
    const protocol = config.use_ssl !== false ? https : http;

    // Cookie goes INSIDE the request body (not HTTP header)
    const body = JSON.stringify({
      request: {
        ...params,
        ...(ucmCookie ? { cookie: ucmCookie } : {}),
      },
    });

    const options = {
      hostname: config.server_url,
      port: config.port || 8089,
      path: '/api',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
      rejectUnauthorized: false,
      timeout: 30000,
    };

    logger.debug(`📞 UCM API: POST /api action=${params.action}`);

    const req = protocol.request(options, (res) => {
      let data = '';
      res.on('data', chunk => (data += chunk));
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error('Invalid response from UCM: ' + data.substring(0, 200))); }
      });
    });

    req.on('error', (err) => {
      if      (err.code === 'ECONNREFUSED')                         reject(new Error('Cannot connect to PBX - check address and port'));
      else if (err.code === 'ENOTFOUND')                            reject(new Error('PBX not found - check the address'));
      else if (err.code === 'ETIMEDOUT' || err.code === 'ESOCKETTIMEDOUT') reject(new Error('Connection timed out'));
      else reject(err);
    });

    req.setTimeout(30000, () => { req.destroy(); reject(new Error('Connection to PBX timed out')); });
    req.write(body);
    req.end();
  });
}

// ── Auto-refresh cookie every 8 min (session lasts 10 min) ──
function startCookieRefresh(config) {
  stopCookieRefresh();
  ucmConfig = config;
  ucmCookieTimer = setInterval(async () => {
    if (!ucmConfig || !ucmCookie) return;
    try { await ucmLogin(ucmConfig); logger.debug('📞 UCM cookie refreshed'); }
    catch (e) { logger.error('📞 UCM cookie refresh failed:', e.message); stopCookieRefresh(); }
  }, 8 * 60 * 1000);
}

function stopCookieRefresh() {
  if (ucmCookieTimer) { clearInterval(ucmCookieTimer); ucmCookieTimer = null; }
}

// ── Challenge-Response Login ──
async function ucmLogin(config) {
  ucmCookie = null;

  // Step 1: challenge
  const challengeResp = await callUcmApi(config, {
    action: 'challenge',
    user: config.username,
    version: '1.0',
  });

  if (challengeResp.status !== 0 || !challengeResp.response?.challenge)
    throw new Error('Failed to get challenge from UCM (status: ' + challengeResp.status + ')');

  const challenge = challengeResp.response.challenge;

  // Step 2: MD5(challenge + password)
  const token = crypto.createHash('md5').update(challenge + config.password).digest('hex');

  // Step 3: login — url field required by new API
  const loginResp = await callUcmApi(config, {
    action: 'login',
    user: config.username,
    token,
    url: 'http://10.1.0.103:3000',
  });

  if (loginResp.status !== 0) {
    if (loginResp.status === -121)
      throw new Error('UCM account locked. Clear the block from UCM Security Settings for IP 10.1.0.103 then retry.');
    if (loginResp.status === -37)
      throw new Error('Incorrect password - check the UCM API user password');
    throw new Error('Login failed (status: ' + loginResp.status + ')');
  }

  // Cookie is in response body (not HTTP header)
  if (loginResp.response?.cookie) ucmCookie = loginResp.response.cookie;

  logger.debug('✅ UCM login OK, cookie: ' + (ucmCookie ? ucmCookie.substring(0, 15) + '…' : 'none'));
  return loginResp;
}

async function ucmLogout(config) {
  stopCookieRefresh();
  try { await callUcmApi(config, { action: 'logout' }); } catch { /* ignore */ }
  ucmCookie = null;
  ucmConfig = null;
}

// ───────────── Get Config ─────────────
exports.getConfig = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM voip_config WHERE id = 1');
    if (result.rows.length === 0) {
      return res.json({});
    }
    const config = { ...result.rows[0] };
    if (config.password) {
      config.password = '********';
    }
    res.json(config);
  } catch (error) {
    logger.error('Error getting VoIP config:', error);
    res.status(500).json({ error: 'Error fetching VoIP settings' });
  }
};

// ───────────── Reset Lockout (clear DB status + cookie) ─────────────
exports.resetLockout = async (req, res) => {
  ucmCookie = null;
  // Clear DB lockout status
  await pool.query(
    `UPDATE voip_config SET last_sync_status = 'idle', last_sync_message = 'Ready to connect', updated_at = NOW() WHERE id = 1`
  ).catch(() => {});
  logger.debug('🔓 VoIP status cleared manually');
  res.json({ message: 'Status cleared. You can try connecting again.' });
};

// ───────────── Save Config ─────────────
exports.saveConfig = async (req, res) => {
  try {
    const {
      pbx_type, server_url, port, username, password,
      use_ssl, auto_sync_enabled, sync_interval_minutes
    } = req.body;

    // Clear session cookie whenever config is saved (new credentials or IP)
    ucmCookie = null;

    let finalPassword = password;
    if (password === '********') {
      const existing = await pool.query('SELECT password FROM voip_config WHERE id = 1');
      if (existing.rows.length > 0) {
        finalPassword = decrypt(existing.rows[0].password);
      }
    }

    // Encrypt password before saving
    const encryptedPassword = encrypt(finalPassword);

    const existing = await pool.query('SELECT id FROM voip_config WHERE id = 1');
    
    if (existing.rows.length === 0) {
      await pool.query(`
        INSERT INTO voip_config (id, pbx_type, server_url, port, username, password, use_ssl, auto_sync_enabled, sync_interval_minutes)
        VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8)
      `, [pbx_type || 'grandstream', server_url, port || 8089, username, encryptedPassword, use_ssl !== false, auto_sync_enabled || false, sync_interval_minutes || 60]);
    } else {
      await pool.query(`
        UPDATE voip_config SET
          pbx_type = $1, server_url = $2, port = $3, username = $4, password = $5,
          use_ssl = $6, auto_sync_enabled = $7, sync_interval_minutes = $8,
          updated_at = NOW()
        WHERE id = 1
      `, [pbx_type || 'grandstream', server_url, port || 8089, username, encryptedPassword, use_ssl !== false, auto_sync_enabled || false, sync_interval_minutes || 60]);
    }

    res.json({ message: 'Settings saved successfully' });
  } catch (error) {
    logger.error('Error saving VoIP config:', error);
    res.status(500).json({ error: 'Error saving VoIP settings' });
  }
};

// ───────────── Test Connection ─────────────
exports.testConnection = async (req, res) => {
  try {
    let config = req.body;

    if (!config.password || config.password === '********') {
      const dbConfig = await pool.query('SELECT * FROM voip_config WHERE id = 1');
      if (dbConfig.rows.length > 0) {
        config = { ...dbConfig.rows[0], ...config };
        config.password = decrypt(dbConfig.rows[0].password);
      }
    }

    if (!config.server_url || !config.username || !config.password) {
      return res.status(400).json({ error: 'Connection details are incomplete' });
    }

    const loginResult = await ucmLogin(config);
    await ucmLogout(config);

    // Update sync status on success
    await pool.query(`UPDATE voip_config SET last_sync_status = 'connected', last_sync_message = 'Connected successfully', updated_at = NOW() WHERE id = 1`);

    res.json({
      success: true,
      message: 'Connected to PBX successfully!'
    });
  } catch (error) {
    logger.error('UCM connection test failed:', error);
    const isLockout = error.message.toLowerCase().includes('locked');
    // Do NOT update DB status on test failure — only actual sync updates the saved status
    res.status(isLockout ? 429 : 400).json({ error: error.message, lockout: isLockout });
  }
};

// ───────────── Sync Extensions ─────────────
exports.syncExtensions = async (req, res) => {
  try {
    const configResult = await pool.query('SELECT * FROM voip_config WHERE id = 1');
    if (configResult.rows.length === 0) {
      return res.status(400).json({ error: 'PBX settings not configured' });
    }

    const config = configResult.rows[0];
    if (!config.server_url || !config.password) {
      return res.status(400).json({ error: 'PBX settings are incomplete' });
    }

    // Decrypt password for UCM login
    config.password = decrypt(config.password);

    logger.debug(`\n📞 Syncing extensions from Grandstream UCM: ${config.server_url}`);

    // Login + start cookie auto-refresh
    await ucmLogin(config);
    startCookieRefresh(config);

    // Fetch all extensions — paginate with options
    let allExtensions = [];
    let page = 1;
    const pageSize = 100;
    let hasMore = true;

    while (hasMore) {
      const resp = await callUcmApi(config, {
        action: 'listAccount',
        options: 'extension,account_type,fullname,status,addr,out_of_service,presence_status',
        item_num: String(pageSize),
        page: String(page),
        sidx: 'extension',
        sord: 'asc',
      });

      if (resp.status !== 0) {
        throw new Error('Failed to fetch extensions: ' + (resp.response?.message || JSON.stringify(resp)));
      }

      const accounts = resp.response?.account || [];
      allExtensions = allExtensions.concat(accounts);

      const totalItems = resp.response?.total_item || 0;
      if (allExtensions.length >= totalItems || accounts.length < pageSize) {
        hasMore = false;
      } else {
        page++;
      }
    }

    // Logout
    await ucmLogout(config);

    logger.debug(`   Found ${allExtensions.length} extensions on UCM`);

    // Get employees for auto-linking
    const employeesResult = await pool.query('SELECT id, full_name, email, phone FROM employees');
    const employees = employeesResult.rows;

    let newCount = 0, updatedCount = 0, errorCount = 0;
    const errors = [];

    for (const ext of allExtensions) {
      try {
        const extension = ext.extension || ext.account_number || '';
        if (!extension) continue;

        const callerIdName = ext.fullname || ext.caller_id_name || ext.callerid || '';
        const callerIdNumber = ext.caller_id_number || extension;
        const department = ext.department || '';
        const email = ext.email || '';
        const accountType = ext.account_type || ext.type || 'SIP';
        const outOfService = ext.out_of_service || 'no';
        const status = outOfService === 'yes' ? 'inactive' : 'active';
        // New API fields
        const presenceStatus = ext.presence_status || ext.status || null; // Idle/InUse/Busy/Ringing/Unavailable
        const ipAddress = ext.addr ? ext.addr.split(':')[0] : null;       // addr = "192.168.1.x:5060"

        // Try auto-link to employee
        let employeeId = null;
        const matchedEmployee = employees.find(emp => {
          // Match by phone/extension
          if (emp.phone && (emp.phone === extension || emp.phone.endsWith(extension))) return true;
          // Match by email
          if (emp.email && email && emp.email.toLowerCase() === email.toLowerCase()) return true;
          // Match by name
          if (callerIdName && emp.full_name) {
            const extName = callerIdName.toLowerCase().trim();
            const empName = emp.full_name.toLowerCase().trim();
            if (extName && empName && (extName === empName || extName.includes(empName) || empName.includes(extName))) return true;
          }
          return false;
        });
        if (matchedEmployee) {
          employeeId = matchedEmployee.id;
        }

        // Upsert
        const existing = await pool.query(
          'SELECT id, employee_id FROM voip_extensions WHERE extension = $1',
          [extension]
        );

        if (existing.rows.length > 0) {
          await pool.query(`
            UPDATE voip_extensions SET
              caller_id_name = $1, caller_id_number = $2, department = $3,
              email = $4, account_type = $5, status = $6,
              employee_id = COALESCE(employee_id, $7),
              out_of_service = $8, raw_data = $9,
              presence_status = $10, ip_address = COALESCE($11, ip_address),
              last_synced_at = NOW(), updated_at = NOW()
            WHERE extension = $12
          `, [callerIdName, callerIdNumber, department, email, accountType, status,
              employeeId, outOfService, JSON.stringify(ext),
              presenceStatus, ipAddress, extension]);
          updatedCount++;
        } else {
          await pool.query(`
            INSERT INTO voip_extensions (
              extension, caller_id_name, caller_id_number, department,
              email, account_type, status, employee_id, out_of_service,
              presence_status, ip_address, raw_data, last_synced_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
          `, [extension, callerIdName, callerIdNumber, department, email, accountType,
              status, employeeId, outOfService, presenceStatus, ipAddress, JSON.stringify(ext)]);
          newCount++;
        }

        if (employeeId) {
          logger.debug(`   ✅ Ext ${extension} (${callerIdName}) → employee #${employeeId}`);
        }
      } catch (err) {
        errorCount++;
        errors.push({ extension: ext.extension, error: err.message });
        logger.error(`   ❌ Error syncing ext ${ext.extension}:`, err.message);
      }
    }

    const totalSynced = newCount + updatedCount;
    const message = `Synced ${totalSynced} extension(s) (${newCount} new, ${updatedCount} updated${errorCount > 0 ? `, ${errorCount} errors` : ''})`;
    // Update config
    await pool.query(`
      UPDATE voip_config SET
        last_sync_at = NOW(),
        last_sync_status = $1,
        last_sync_message = $2,
        last_sync_count = $3,
        updated_at = NOW()
      WHERE id = 1
    `, [errorCount === 0 ? 'success' : 'partial', message, totalSynced]);

    // Log sync
    await pool.query(`
      INSERT INTO voip_sync_logs (sync_type, total_found, new_count, updated_count, error_count, status, message, details)
      VALUES ('extensions', $1, $2, $3, $4, $5, $6, $7)
    `, [allExtensions.length, newCount, updatedCount, errorCount, errorCount === 0 ? 'success' : 'partial', message, JSON.stringify({ errors })]);

    logger.debug(`   📞 Sync complete: ${message}`);

    res.json({
      total: allExtensions.length,
      new: newCount,
      updated: updatedCount,
      errors: errorCount,
      message,
      errorDetails: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    logger.error('❌ Error syncing extensions:', error);

    try {
      await pool.query(`
        UPDATE voip_config SET
          last_sync_at = NOW(), last_sync_status = 'error',
          last_sync_message = $1, updated_at = NOW()
        WHERE id = 1
      `, [error.message]);

      await pool.query(`
        INSERT INTO voip_sync_logs (sync_type, status, message)
        VALUES ('extensions', 'error', $1)
      `, [error.message]);
    } catch (logErr) {
      logger.error('Error logging sync failure:', logErr);
    }

    await ucmLogout({}).catch(() => {});
    res.status(500).json({ error: error.message });
  }
};

// ───────────── Get Extensions ─────────────
exports.getExtensions = async (req, res) => {
  try {
    const { status, department, linked } = req.query;
    let query = `
      SELECT e.*, emp.full_name as employee_name 
      FROM voip_extensions e 
      LEFT JOIN employees emp ON e.employee_id = emp.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      params.push(status);
      query += ` AND e.status = $${params.length}`;
    }
    if (department) {
      params.push(department);
      query += ` AND e.department = $${params.length}`;
    }
    if (linked === 'yes') {
      query += ` AND e.employee_id IS NOT NULL`;
    } else if (linked === 'no') {
      query += ` AND e.employee_id IS NULL`;
    }

    query += ' ORDER BY e.extension ASC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching extensions:', error);
    res.status(500).json({ error: 'Error fetching extensions' });
  }
};

// ───────────── Link Extension to Employee ─────────────
exports.linkExtension = async (req, res) => {
  try {
    const { id } = req.params;
    const { employee_id } = req.body;

    await pool.query(
      'UPDATE voip_extensions SET employee_id = $1, updated_at = NOW() WHERE id = $2',
      [employee_id || null, id]
    );

    res.json({ message: employee_id ? 'Extension linked to employee' : 'Extension unlinked' });
  } catch (error) {
    logger.error('Error linking extension:', error);
    res.status(500).json({ error: 'Error linking extension' });
  }
};

// ───────────── Link Extension to entire Department ─────────────
exports.linkExtensionToDept = async (req, res) => {
  try {
    const { id } = req.params;
    const { department_id } = req.body;
    if (!department_id) return res.status(400).json({ error: 'department_id مطلوب' });

    // Get the extension number
    const extResult = await pool.query('SELECT extension FROM voip_extensions WHERE id = $1', [id]);
    if (extResult.rows.length === 0) return res.status(404).json({ error: 'التحويلة غير موجودة' });
    const extensionNumber = extResult.rows[0].extension;

    // Update extension field for all active employees in this department
    const updated = await pool.query(
      `UPDATE employees SET extension = $1, updated_at = NOW()
       WHERE department_id = $2 AND is_active = true
       RETURNING id, full_name`,
      [extensionNumber, department_id]
    );

    res.json({
      success: true,
      extension: extensionNumber,
      updatedCount: updated.rows.length,
      employees: updated.rows.map(e => e.full_name),
      message: `تم ربط التحويلة ${extensionNumber} بـ ${updated.rows.length} موظف في القسم`
    });
  } catch (error) {
    logger.error('Error linking extension to department:', error);
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// ───────────── Get Stats ─────────────
exports.getStats = async (req, res) => {
  try {
    const configResult = await pool.query('SELECT last_sync_at, last_sync_status, last_sync_count, last_sync_message FROM voip_config WHERE id = 1');
    const config = configResult.rows[0] || {};

    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'active') as active,
        COUNT(*) FILTER (WHERE status = 'inactive') as inactive,
        COUNT(*) FILTER (WHERE employee_id IS NOT NULL) as linked,
        COUNT(*) FILTER (WHERE employee_id IS NULL) as unlinked,
        COUNT(DISTINCT department) FILTER (WHERE department IS NOT NULL AND department != '') as departments
      FROM voip_extensions
    `);

    res.json({
      ...stats.rows[0],
      last_sync_at: config.last_sync_at,
      last_sync_status: config.last_sync_status,
      last_sync_count: config.last_sync_count,
      last_sync_message: config.last_sync_message
    });
  } catch (error) {
    logger.error('Error getting VoIP stats:', error);
    res.status(500).json({ error: 'Error getting stats' });
  }
};

// ───────────── Get Sync Logs ─────────────
exports.getSyncLogs = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM voip_sync_logs ORDER BY created_at DESC LIMIT 50'
    );
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching VoIP sync logs:', error);
    res.status(500).json({ error: 'Error fetching sync logs' });
  }
};

// ───────────── Delete Extension ─────────────
exports.deleteExtension = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM voip_extensions WHERE id = $1', [id]);
    res.json({ message: 'Extension deleted' });
  } catch (error) {
    logger.error('Error deleting extension:', error);
    res.status(500).json({ error: 'Error deleting extension' });
  }
};
