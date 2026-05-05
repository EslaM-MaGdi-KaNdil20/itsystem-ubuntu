const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/csatController');
const { requireAuth, requirePermission } = require('../middleware/auth');

// Public: submit CSAT (no login required — uses ticket_number as identifier)
router.post('/:ticket_number', ctrl.submitCSAT);

// Protected: view CSAT data
router.get('/stats', requireAuth, requirePermission('tickets_view'), ctrl.getCSATStats);
router.get('/ticket/:id', requireAuth, requirePermission('tickets_view'), ctrl.getTicketCSAT);

module.exports = router;
