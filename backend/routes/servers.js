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

/**
 * @swagger
 * /servers:
 *   get:
 *     tags: [Servers]
 *     summary: Get all servers
 *     responses:
 *       200:
 *         description: List of servers
 *   post:
 *     tags: [Servers]
 *     summary: Create a server
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *               ip_address:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [active, inactive, maintenance]
 *     responses:
 *       201:
 *         description: Server created
 *
 * /servers/stats:
 *   get:
 *     tags: [Servers]
 *     summary: Get server statistics
 *     responses:
 *       200:
 *         description: Server stats
 *
 * /servers/{id}:
 *   get:
 *     tags: [Servers]
 *     summary: Get server by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Server details
 *   put:
 *     tags: [Servers]
 *     summary: Update server
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Server updated
 *   delete:
 *     tags: [Servers]
 *     summary: Delete server
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Server deleted
 */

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
