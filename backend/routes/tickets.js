const express = require('express');
const router = express.Router();
const ticketsController = require('../controllers/ticketsController');
const { requireAuth } = require('../middleware/auth');

// Public route - anyone can create a ticket
router.post('/', ticketsController.createTicket);

// Public route - track ticket by ticket_number (no auth needed)
router.get('/track/:ticket_number', ticketsController.trackTicket);

// Protected routes - require authentication
// Stats and IT users MUST come before /:id
router.get('/stats', requireAuth, ticketsController.getTicketStats);
router.get('/it-users', requireAuth, ticketsController.getITUsers);

router.get('/', requireAuth, ticketsController.getAllTickets);
router.get('/:id', requireAuth, ticketsController.getTicketById);
router.put('/:id', requireAuth, ticketsController.updateTicket);
router.delete('/:id', requireAuth, ticketsController.deleteTicket);
router.post('/:id/comments', requireAuth, ticketsController.addComment);
router.put('/:id/assign', requireAuth, ticketsController.assignTicket);
router.put('/:id/status', requireAuth, ticketsController.changeStatus);

module.exports = router;
