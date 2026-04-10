const express    = require('express');
const router     = express.Router();
const { requireAuth, requirePermission } = require('../middleware/auth');
const c          = require('../controllers/switchesController');

router.use(requireAuth);

router.get ('/',                      requirePermission('switches_view'),   c.getAll);
router.get ('/stats',                 requirePermission('switches_view'),   c.getStats);
router.get ('/alerts',                requirePermission('switches_view'),   c.getAlerts);
router.put ('/alerts/resolve-all',    requirePermission('switches_view'),   c.resolveAllAlerts);
router.put ('/alerts/:id/resolve',    requirePermission('switches_view'),   c.resolveAlert);
router.post('/poll-now',              requirePermission('switches_manage'), c.pollNow);
router.get ('/dashboard',             requirePermission('switches_view'),   c.getDashboard);
router.get ('/traffic-history',       requirePermission('switches_view'),   c.getTrafficHistory);
router.get ('/topology',              requirePermission('switches_view'),   c.getTopology);
router.get ('/notify-settings',       requirePermission('switches_view'),   c.getNotifySettings);
router.put ('/notify-settings',       requirePermission('switches_manage'), c.updateNotifySettings);
router.post('/test-telegram',         requirePermission('switches_manage'), c.testTelegram);
router.get ('/vlans/overview',         requirePermission('switches_view'),   c.getVlanOverview);
router.get ('/health/overview',       requirePermission('switches_view'),   c.getHealthOverview);
router.get ('/port-utilization',     requirePermission('switches_view'),   c.getPortUtilization);
router.get ('/availability',         requirePermission('switches_view'),   c.getAvailability);

router.get ('/:id/ports',             requirePermission('switches_view'),   c.getSwitchPorts);
router.get ('/:id/mac-table',         requirePermission('switches_view'),   c.getMacTableCtrl);
router.get ('/:id/neighbors',         requirePermission('switches_view'),   c.getNeighborsCtrl);
router.get ('/:id/vlans',             requirePermission('switches_view'),   c.getVlansCtrl);
router.get ('/:id/poe',               requirePermission('switches_view'),   c.getPoeCtrl);
router.get ('/:id/health',            requirePermission('switches_view'),   c.getHealthCtrl);
router.get ('/:id/stp',               requirePermission('switches_view'),   c.getStpCtrl);
router.get ('/:id/port-security',    requirePermission('switches_view'),   c.getPortSecurityCtrl);
router.get ('/:id/ports/:ifIndex/connected', requirePermission('switches_view'), c.getPortConnected);
router.post('/:id/test',              requirePermission('switches_manage'), c.testConnection);

router.post('/',                      requirePermission('switches_manage'), c.createSwitch);
router.put ('/:id',                   requirePermission('switches_manage'), c.updateSwitch);
router.delete('/:id',                 requirePermission('switches_manage'), c.deleteSwitch);

module.exports = router;
