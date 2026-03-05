const express = require('express');
const router = express.Router();
const serversController = require('../controllers/serversController');
const { validate, validateId, V } = require('../middleware/validate');
const { requireAuth, requirePermission } = require('../middleware/auth');

const serverRules = {
  name: [V.required('name', 'اسم السيرفر'), V.string('name', 'الاسم', { min: 1, max: 100 })],
  ip_address: [V.ip('ip_address', 'عنوان IP')],
  status: [V.enum('status', 'الحالة', ['active', 'inactive', 'maintenance'])],
};

router.use(requireAuth);
router.use(requirePermission('it_servers_view'));

router.get('/stats', serversController.getServerStats);
router.post('/import-from-proxmox', requirePermission('it_servers_manage'), serversController.importFromProxmox);

// Remote access logs
router.get('/:id/access-logs', validateId, serversController.getAccessLogs);
router.post('/:id/access-logs', requirePermission('it_servers_manage'), validateId, serversController.addAccessLog);
router.put('/:id/access-logs/:logId', requirePermission('it_servers_manage'), validateId, serversController.updateAccessLog);
router.delete('/:id/access-logs/:logId', requirePermission('it_servers_manage'), validateId, serversController.deleteAccessLog);

// Hardware health monitoring
router.get('/health/agent-script', serversController.getAgentScript);
router.post('/health/agent', (req, res, next) => {
  // Allow agent key OR normal JWT
  const agentKey = req.headers['x-agent-key'];
  const envKey = process.env.AGENT_KEY;
  if (envKey && agentKey === envKey) return next();
  requireAuth(req, res, next);
}, serversController.agentPushHealth);
router.post('/health/check-now', requirePermission('it_servers_manage'), serversController.triggerHealthCheck);
router.get('/health/:id/history', validateId, serversController.getServerHealthHistory);
router.get('/:id/health', validateId, serversController.getServerHealth);

// Health alerts
router.get('/alerts/all', serversController.getAllAlerts);
router.get('/alerts/unread-count', serversController.getUnreadAlertsCount);
router.put('/alerts/read-all', serversController.markAllAlertsRead);
router.put('/alerts/:alertId/read', serversController.markAlertRead);
router.put('/alerts/:alertId/resolve', serversController.resolveAlert);
router.get('/:id/alerts', validateId, serversController.getServerAlerts);

router.get('/:id', validateId, serversController.getServerById);
router.get('/', serversController.getAllServers);
router.post('/', requirePermission('it_servers_manage'), validate(serverRules), serversController.createServer);
router.put('/:id', requirePermission('it_servers_manage'), validateId, validate({ ...serverRules, name: [V.string('name', 'الاسم', { min: 1, max: 100 })] }), serversController.updateServer);
router.delete('/:id', requirePermission('it_servers_manage'), validateId, serversController.deleteServer);

module.exports = router;
