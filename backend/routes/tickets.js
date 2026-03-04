const express = require('express');
const router = express.Router();
const ticketsController = require('../controllers/ticketsController');
const { requireAuth, requirePermission } = require('../middleware/auth');

// Public route - anyone can create a ticket
router.post('/', ticketsController.createTicket);

// Public route - track ticket by ticket_number (no auth needed)
router.get('/track/:ticket_number', ticketsController.trackTicket);

// Protected routes - require authentication and permission
// Stats and IT users MUST come before /:id
router.get('/stats', requireAuth, requirePermission('tickets_view'), ticketsController.getTicketStats);
router.get('/it-users', requireAuth, requirePermission('tickets_view'), ticketsController.getITUsers);

router.get('/', requireAuth, requirePermission('tickets_view'), ticketsController.getAllTickets);
router.get('/:id', requireAuth, requirePermission('tickets_view'), ticketsController.getTicketById);
router.put('/:id', requireAuth, requirePermission('tickets_manage'), ticketsController.updateTicket);
router.delete('/:id', requireAuth, requirePermission('tickets_manage'), ticketsController.deleteTicket);
router.post('/:id/comments', requireAuth, requirePermission('tickets_manage'), ticketsController.addComment);
router.put('/:id/assign', requireAuth, requirePermission('tickets_manage'), ticketsController.assignTicket);
router.put('/:id/status', requireAuth, requirePermission('tickets_manage'), ticketsController.changeStatus);

module.exports = router;
