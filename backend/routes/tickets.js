const express = require('express');
const router = express.Router();
const ticketsController = require('../controllers/ticketsController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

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
router.post('/', validate({
  requester_name:  [V.required('requester_name', 'اسم مقدم الطلب'), V.string('requester_name', 'الاسم', { min: 2, max: 100 })],
  requester_email: [V.required('requester_email', 'البريد الإلكتروني'), V.email('requester_email', 'البريد')],
  subject:         [V.required('subject', 'الموضوع'), V.string('subject', 'الموضوع', { min: 3, max: 200 })],
  description:     [V.required('description', 'الوصف'), V.string('description', 'الوصف', { min: 5, max: 5000 })],
  priority:        [V.enum('priority', 'الأولوية', ['low', 'medium', 'high', 'critical'])],
}), ticketsController.createTicket);

// Public route - track ticket by ticket_number (no auth needed)
router.get('/track/:ticket_number', ticketsController.trackTicket);

// Protected routes - require authentication and permission
// Stats and IT users MUST come before /:id
router.get('/stats', requireAuth, requirePermission('tickets_view'), ticketsController.getTicketStats);
router.get('/it-users', requireAuth, requirePermission('tickets_view'), ticketsController.getITUsers);

router.get('/', requireAuth, requirePermission('tickets_view'), ticketsController.getAllTickets);
router.get('/:id', requireAuth, requirePermission('tickets_view'), validateId, ticketsController.getTicketById);
router.put('/:id', requireAuth, requirePermission('tickets_manage'), validateId, ticketsController.updateTicket);
router.delete('/:id', requireAuth, requirePermission('tickets_manage'), validateId, ticketsController.deleteTicket);
router.post('/:id/comments', requireAuth, requirePermission('tickets_manage'), validateId, validate({
  content: [V.required('content', 'محتوى التعليق'), V.string('content', 'التعليق', { min: 1, max: 2000 })],
}), ticketsController.addComment);
router.put('/:id/assign', requireAuth, requirePermission('tickets_manage'), validateId, validate({
  assigned_to: [V.required('assigned_to', 'المُسند إليه'), V.number('assigned_to', 'المُسند إليه', { integer: true, min: 1 })],
}), ticketsController.assignTicket);
router.put('/:id/status', requireAuth, requirePermission('tickets_manage'), validateId, validate({
  status: [V.required('status', 'الحالة'), V.enum('status', 'الحالة', ['open', 'in_progress', 'resolved', 'closed'])],
}), ticketsController.changeStatus);

module.exports = router;
