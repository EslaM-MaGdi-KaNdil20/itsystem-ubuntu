const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/omadaController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('omada_view'));

// Stats (before /:id)
router.get('/stats', ctrl.getStats);

// Config
router.get('/config', ctrl.getConfig);
router.put('/config',
  requirePermission('omada_manage'),
  validate({
    controller_url: [V.required('controller_url', 'رابط الـ Controller'), V.string('controller_url', 'رابط الـ Controller', { max: 500 })],
    client_id:      [V.required('client_id', 'Client ID'), V.string('client_id', 'Client ID', { max: 255 })],
    client_secret:  [V.required('client_secret', 'Client Secret')],
  }),
  ctrl.saveConfig
);

// Test connection
router.post('/test-connection',
  requirePermission('omada_manage'),
  validate({
    controller_url: [V.required('controller_url', 'رابط الـ Controller')],
    client_id:      [V.required('client_id', 'Client ID')],
    client_secret:  [V.required('client_secret', 'Client Secret')],
  }),
  ctrl.testConnection
);

// Sync
router.post('/sync', requirePermission('omada_manage'), ctrl.sync);

// Data
router.get('/aps',     ctrl.getAPs);
router.get('/clients', ctrl.getClients);

// Advanced dashboard & history
router.get('/dashboard', ctrl.getDashboard);
router.get('/client-history/:mac', ctrl.getClientHistory);
router.get('/history-stats', ctrl.getHistoryStats);
router.get('/ap-detail/:mac', ctrl.getAPDetail);
router.get('/alerts', ctrl.getAlerts);
router.get('/ssid-analytics', ctrl.getSSIDAnalytics);
router.get('/health-score', ctrl.getHealthScore);
router.get('/unknown-devices', ctrl.getUnknownDevices);
router.get('/roaming/:mac', ctrl.getRoaming);
router.get('/device-insights', ctrl.getDeviceInsights);
router.get('/compare-aps', ctrl.compareAPs);
router.get('/export', ctrl.exportData);

module.exports = router;
