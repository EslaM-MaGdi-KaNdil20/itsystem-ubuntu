const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/reportsController');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');

router.use(requireAuth);
// Reports accessible to anyone with dashboard permission
router.use(requirePermission('dashboard'));

router.get('/tickets/trend',   ctrl.getTicketTrend);
router.get('/team',            ctrl.getTeamPerformance);
router.get('/sla',             ctrl.getSLATrend);
router.get('/assets',          ctrl.getAssetStats);
router.get('/csat',            ctrl.getCSATSummary);

module.exports = router;
