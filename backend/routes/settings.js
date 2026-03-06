const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);

// Notification Preferences
router.get('/notifications', settingsController.getNotificationPreferences);
router.put('/notifications', requirePermission('settings_manage'), settingsController.updateNotificationPreferences);

// Security Settings
router.get('/security', settingsController.getSecuritySettings);
router.put('/security', requirePermission('settings_manage'), settingsController.updateSecuritySettings);

module.exports = router;
