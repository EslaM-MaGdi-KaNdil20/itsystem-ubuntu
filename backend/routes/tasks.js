const express = require('express');
const router = express.Router();
const tasksController = require('../controllers/tasksController');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

/**
 * @swagger
 * /tasks:
 *   get:
 *     tags: [Tasks]
 *     summary: Get all tasks for the current user
 *     responses:
 *       200:
 *         description: List of tasks grouped by status
 *   post:
 *     tags: [Tasks]
 *     summary: Create a new task
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high]
 *               due_date:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Task created
 *
 * /tasks/{id}:
 *   get:
 *     tags: [Tasks]
 *     summary: Get task by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Task details
 *   put:
 *     tags: [Tasks]
 *     summary: Update task
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Task updated
 *   delete:
 *     tags: [Tasks]
 *     summary: Delete task
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Task deleted
 *
 * /tasks/{id}/move:
 *   put:
 *     tags: [Tasks]
 *     summary: Move task (drag & drop status change)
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
 *               position:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Task moved
 *
 * /tasks/{id}/assign:
 *   put:
 *     tags: [Tasks]
 *     summary: Assign task to a user
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Task assigned
 */

// Users list for assign dropdown
router.get('/users-list', tasksController.getUsersList);

// Tasks CRUD
router.get('/', tasksController.getAll);
router.get('/:id', tasksController.getById);
router.post('/', tasksController.create);
router.put('/:id', tasksController.update);
router.delete('/:id', tasksController.remove);

// Move (drag & drop)
router.put('/:id/move', tasksController.moveTask);

// Assign
router.put('/:id/assign', tasksController.assignTask);

// Comments
router.post('/:id/comments', tasksController.addComment);

module.exports = router;
