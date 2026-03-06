const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { requireAuth, requirePermission } = require('../middleware/auth');

/**
 * @swagger
 * /dashboard/stats:
 *   get:
 *     tags: [Dashboard]
 *     summary: Get dashboard statistics
 *     description: Returns aggregated counts and stats for all main entities
 *     responses:
 *       200:
 *         description: Dashboard statistics object
 */
router.get('/stats', requireAuth, requirePermission('dashboard'), dashboardController.getDashboardStats);

module.exports = router;
