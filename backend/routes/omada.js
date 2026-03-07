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
    username:       [V.required('username', 'اسم المستخدم'), V.string('username', 'اسم المستخدم', { max: 255 })],
  }),
  ctrl.saveConfig
);

// Test connection
router.post('/test-connection',
  requirePermission('omada_manage'),
  validate({
    controller_url: [V.required('controller_url', 'رابط الـ Controller')],
    username:       [V.required('username', 'اسم المستخدم')],
    password:       [V.required('password', 'كلمة المرور')],
  }),
  ctrl.testConnection
);

// Sync
router.post('/sync', requirePermission('omada_manage'), ctrl.sync);

// Data
router.get('/aps',     ctrl.getAPs);
router.get('/clients', ctrl.getClients);

module.exports = router;
