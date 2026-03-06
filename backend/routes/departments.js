const express = require('express');
const router = express.Router();
const departmentsController = require('../controllers/departmentsController');
const departmentsExport = require('../controllers/departmentsExport');
const departmentsImport = require('../controllers/departmentsImportController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

// Apply auth and base permission to all routes
router.use(requireAuth);
router.use(requirePermission('departments_view'));

// Export routes
router.get('/export/excel', departmentsExport.exportToExcel);

// Import routes
router.get('/import/template', departmentsImport.getTemplate);
router.post('/import/preview', requirePermission('departments_manage'), departmentsImport.uploadMiddleware, departmentsImport.previewImport);
router.post('/import/execute', requirePermission('departments_manage'), departmentsImport.uploadMiddleware, departmentsImport.executeImport);

/**
 * @swagger
 * /departments:
 *   get:
 *     tags: [Departments]
 *     summary: Get all departments
 *     responses:
 *       200:
 *         description: List of departments
 *   post:
 *     tags: [Departments]
 *     summary: Create a department
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Department created
 *
 * /departments/{id}:
 *   get:
 *     tags: [Departments]
 *     summary: Get department by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Department details
 *   put:
 *     tags: [Departments]
 *     summary: Update department
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Department updated
 *   delete:
 *     tags: [Departments]
 *     summary: Delete department
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Department deleted
 */

// CRUD routes
router.get('/', departmentsController.getAll);
router.get('/:id', validateId, departmentsController.getById);
router.post('/', requirePermission('departments_manage'), validate({
  name: [V.required('name', 'اسم القسم'), V.string('name', 'الاسم', { min: 2, max: 100 })],
  description: [V.string('description', 'الوصف', { max: 500 })],
}), departmentsController.create);
router.put('/:id', requirePermission('departments_manage'), validateId, validate({
  name: [V.string('name', 'الاسم', { min: 2, max: 100 })],
  description: [V.string('description', 'الوصف', { max: 500 })],
}), departmentsController.update);
router.delete('/:id', requirePermission('departments_manage'), validateId, departmentsController.delete);

module.exports = router;
