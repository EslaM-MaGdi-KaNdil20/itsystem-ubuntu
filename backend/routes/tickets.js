const express = require('express');
const router = express.Router();
const ticketsController = require('../controllers/ticketsController');
const { requireAuth, requirePermission } = require('../middleware/auth');

/**
 * @swagger
 * /tickets:
 *   post:
 *     tags: [Tickets]
 *     summary: Create a new ticket (public — no auth required)
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [requester_name, requester_email, subject, description]
 *             properties:
 *               requester_name:
 *                 type: string
 *               requester_email:
 *                 type: string
 *               subject:
 *                 type: string
 *               description:
 *                 type: string
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *     responses:
 *       201:
 *         description: Ticket created with ticket_number
 *   get:
 *     tags: [Tickets]
 *     summary: Get all tickets
 *     responses:
 *       200:
 *         description: List of tickets
 */

/**
 * @swagger
 * /tickets/track/{ticket_number}:
 *   get:
 *     tags: [Tickets]
 *     summary: Track ticket by number (public)
 *     security: []
 *     parameters:
 *       - in: path
 *         name: ticket_number
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Ticket status
 *
 * /tickets/stats:
 *   get:
 *     tags: [Tickets]
 *     summary: Get ticket statistics
 *     responses:
 *       200:
 *         description: Ticket stats
 *
 * /tickets/{id}:
 *   get:
 *     tags: [Tickets]
 *     summary: Get ticket by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Ticket details
 *   put:
 *     tags: [Tickets]
 *     summary: Update ticket
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Ticket updated
 *   delete:
 *     tags: [Tickets]
 *     summary: Delete ticket
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Ticket deleted
 *
 * /tickets/{id}/assign:
 *   put:
 *     tags: [Tickets]
 *     summary: Assign ticket to IT user
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               assigned_to:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Ticket assigned
 *
 * /tickets/{id}/status:
 *   put:
 *     tags: [Tickets]
 *     summary: Change ticket status
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [open, in_progress, resolved, closed]
 *     responses:
 *       200:
 *         description: Status changed
 */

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
