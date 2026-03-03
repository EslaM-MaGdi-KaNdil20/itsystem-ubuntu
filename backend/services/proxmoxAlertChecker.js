const pool = require('../config/database');
const ProxmoxService = require('./proxmoxService');

let intervalHandle = null;

async function getActiveConfig() {
  const result = await pool.query('SELECT * FROM proxmox_config WHERE is_active = true LIMIT 1');
  return result.rows[0] || null;
}

async function getThresholds(configId) {
  const result = await pool.query('SELECT * FROM proxmox_thresholds WHERE config_id = $1 AND enabled = true', [configId]);
  if (result.rows.length === 0) {
    return [
      { metric: 'cpu', warning_threshold: 80, critical_threshold: 95 },
      { metric: 'memory', warning_threshold: 80, critical_threshold: 95 },
      { metric: 'disk', warning_threshold: 85, critical_threshold: 95 },
    ];
  }
  return result.rows;
}

async function isDuplicate(configId, alertType, resourceId, severity) {
  const result = await pool.query(
    `SELECT id FROM proxmox_alerts WHERE config_id = $1 AND alert_type = $2 AND resource_id = $3 AND severity = $4 
     AND resolved_at IS NULL AND created_at > NOW() - INTERVAL '30 minutes'`,
    [configId, alertType, resourceId, severity]
  );
  return result.rows.length > 0;
}

async function createAlert(configId, data) {
  const dup = await isDuplicate(configId, data.alert_type, data.resource_id, data.severity);
  if (dup) return;
  await pool.query(
    `INSERT INTO proxmox_alerts (config_id, alert_type, severity, resource_type, resource_id, resource_name, message, threshold_value, current_value)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [configId, data.alert_type, data.severity, data.resource_type, data.resource_id, data.resource_name, data.message, data.threshold_value, data.current_value]
  );
  console.log(`[Alert] ${data.severity.toUpperCase()}: ${data.message}`);
}

function checkThreshold(value, thresholds) {
  if (value >= thresholds.critical_threshold) return 'critical';
  if (value >= thresholds.warning_threshold) return 'warning';
  return null;
}

async function checkAlerts() {
  try {
    const config = await getActiveConfig();
    if (!config) return;

    const svc = new ProxmoxService({
      host: config.host, port: config.port,
      tokenId: config.token_id, tokenSecret: config.token_secret,
      verifySsl: config.verify_ssl
    });

    const thresholds = await getThresholds(config.id);
    const thMap = {};
    thresholds.forEach(t => { thMap[t.metric] = t; });

    // Check all nodes
    const nodes = await svc.getNodes();
    for (const node of nodes) {
      if (node.status !== 'online') {
        await createAlert(config.id, {
          alert_type: 'node_offline', severity: 'critical',
          resource_type: 'node', resource_id: node.node, resource_name: node.node,
          message: `Node ${node.node} is offline!`, threshold_value: 0, current_value: 0
        });
        continue;
      }

      // Node CPU
      if (thMap.cpu) {
        const cpuPct = ((node.cpu || 0) * 100).toFixed(1);
        const sev = checkThreshold(cpuPct, thMap.cpu);
        if (sev) {
          await createAlert(config.id, {
            alert_type: 'node_cpu', severity: sev,
            resource_type: 'node', resource_id: node.node, resource_name: node.node,
            message: `Node ${node.node} CPU at ${cpuPct}%`,
            threshold_value: sev === 'critical' ? thMap.cpu.critical_threshold : thMap.cpu.warning_threshold,
            current_value: cpuPct
          });
        }
      }

      // Node Memory
      if (thMap.memory && node.maxmem) {
        const memPct = ((node.mem / node.maxmem) * 100).toFixed(1);
        const sev = checkThreshold(memPct, thMap.memory);
        if (sev) {
          await createAlert(config.id, {
            alert_type: 'node_memory', severity: sev,
            resource_type: 'node', resource_id: node.node, resource_name: node.node,
            message: `Node ${node.node} Memory at ${memPct}%`,
            threshold_value: sev === 'critical' ? thMap.memory.critical_threshold : thMap.memory.warning_threshold,
            current_value: memPct
          });
        }
      }

      // Node Disk
      if (thMap.disk && node.maxdisk) {
        const diskPct = ((node.disk / node.maxdisk) * 100).toFixed(1);
        const sev = checkThreshold(diskPct, thMap.disk);
        if (sev) {
          await createAlert(config.id, {
            alert_type: 'node_disk', severity: sev,
            resource_type: 'node', resource_id: node.node, resource_name: node.node,
            message: `Node ${node.node} Disk at ${diskPct}%`,
            threshold_value: sev === 'critical' ? thMap.disk.critical_threshold : thMap.disk.warning_threshold,
            current_value: diskPct
          });
        }
      }

      // Check guests on this node
      try {
        const vms = await svc.getVMs(node.node);
        const cts = await svc.getContainers(node.node);
        const guests = [...(vms || []), ...(cts || [])];

        for (const g of guests) {
          if (g.status !== 'running') continue;
          const name = g.name || `ID ${g.vmid}`;

          if (thMap.guest_cpu) {
            const cpuPct = ((g.cpu || 0) * 100).toFixed(1);
            const sev = checkThreshold(cpuPct, thMap.guest_cpu);
            if (sev) {
              await createAlert(config.id, {
                alert_type: 'guest_cpu', severity: sev,
                resource_type: g.type || 'qemu', resource_id: String(g.vmid), resource_name: name,
                message: `${name} CPU at ${cpuPct}%`,
                threshold_value: sev === 'critical' ? thMap.guest_cpu.critical_threshold : thMap.guest_cpu.warning_threshold,
                current_value: cpuPct
              });
            }
          }

          if (thMap.guest_memory && g.maxmem) {
            const memPct = ((g.mem / g.maxmem) * 100).toFixed(1);
            const sev = checkThreshold(memPct, thMap.guest_memory);
            if (sev) {
              await createAlert(config.id, {
                alert_type: 'guest_memory', severity: sev,
                resource_type: g.type || 'qemu', resource_id: String(g.vmid), resource_name: name,
                message: `${name} Memory at ${memPct}%`,
                threshold_value: sev === 'critical' ? thMap.guest_memory.critical_threshold : thMap.guest_memory.warning_threshold,
                current_value: memPct
              });
            }
          }
        }
      } catch (e) {
        console.error(`[AlertChecker] Error checking guests on ${node.node}:`, e.message);
      }
    }
  } catch (error) {
    console.error('[AlertChecker] Error:', error.message);
  }
}

function startAlertChecker(intervalMinutes = 5) {
  console.log(`[AlertChecker] Starting with ${intervalMinutes}min interval`);
  checkAlerts();
  intervalHandle = setInterval(checkAlerts, intervalMinutes * 60 * 1000);
}

function stopAlertChecker() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
    console.log('[AlertChecker] Stopped');
  }
}

module.exports = { checkAlerts, startAlertChecker, stopAlertChecker };
