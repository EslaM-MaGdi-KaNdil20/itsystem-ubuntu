const express = require('express');
const router = express.Router();
const voipController = require('../controllers/voipController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validateId } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('voip_view'));

// Config
router.get('/config', voipController.getConfig);
router.post('/config', requirePermission('voip_manage'), voipController.saveConfig);

// Connection
router.post('/test-connection', requirePermission('voip_manage'), voipController.testConnection);
router.post('/reset-lockout', requirePermission('voip_manage'), voipController.resetLockout);

// Sync
router.post('/sync-extensions', requirePermission('voip_manage'), voipController.syncExtensions);

// Extensions
router.get('/extensions', voipController.getExtensions);
router.put('/extensions/:id/link', requirePermission('voip_manage'), validateId, voipController.linkExtension);
router.put('/extensions/:id/link-dept', requirePermission('voip_manage'), validateId, voipController.linkExtensionToDept);
router.delete('/extensions/:id', requirePermission('voip_manage'), validateId, voipController.deleteExtension);

// Stats & Logs
router.get('/stats', voipController.getStats);
router.get('/sync-logs', voipController.getSyncLogs);

module.exports = router;
