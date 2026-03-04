const express = require('express');
const router = express.Router();
const {
  getActivityLogs,
  getActivityStats,
  getRecentActivities,
  clearOldLogs
} = require('../controllers/activityLogController');
const { requireAuth, requirePermission } = require('../middleware/auth');

// Apply authentication and permission to all routes
router.use(requireAuth);
router.use(requirePermission('activity_logs'));

// Get all activity logs with pagination and filters
router.get('/', getActivityLogs);

// Get activity statistics
router.get('/stats', getActivityStats);

// Get recent activities for dashboard
router.get('/recent', getRecentActivities);

// Clear old logs (admin only)
router.delete('/clear', clearOldLogs);

module.exports = router;
