const express = require('express');
const router = express.Router();
const adController = require('../controllers/adController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);
router.use(requirePermission('ad_view'));

// Config
router.get('/config', adController.getConfig);
router.post('/config', requirePermission('ad_manage'), adController.saveConfig);
router.post('/test-connection', requirePermission('ad_manage'), adController.testConnection);

// Sync & Fetch
router.post('/sync', requirePermission('ad_manage'), adController.syncADUsers);
router.get('/fetch-users', adController.fetchADUsers);

// Local AD cache
router.get('/users', adController.getADUsers);
router.get('/stats', adController.getStats);
router.get('/sync-logs', adController.getSyncLogs);

// Create local users/employees from AD
router.post('/create-user', requirePermission('ad_manage'), adController.createUserFromAD);
router.post('/create-employee', requirePermission('ad_manage'), adController.createEmployeeFromAD);
router.post('/bulk-create-users', requirePermission('ad_manage'), adController.bulkCreateUsers);
router.post('/bulk-create-employees', requirePermission('ad_manage'), adController.bulkCreateEmployees);
router.get('/preview-employee/:ad_user_id', adController.previewEmployeeAutoLink);

// Unlink
router.put('/unlink/:id', requirePermission('ad_manage'), adController.unlinkADUser);

// OUs & Groups (Departments sync)
router.get('/fetch-ous', adController.fetchADOUs);
router.get('/fetch-groups', adController.fetchADGroups);
router.post('/sync-as-departments', requirePermission('ad_manage'), adController.syncAsDepartments);
router.get('/groups-ous', adController.getADGroupsOUs);
router.post('/fix-employee-departments', requirePermission('ad_manage'), adController.fixEmployeeDepartments);

module.exports = router;
