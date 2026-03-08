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

module.exports = router;
