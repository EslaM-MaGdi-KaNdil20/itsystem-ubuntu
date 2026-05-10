const express = require('express');
const router = express.Router();
const employeesController = require('../controllers/employeesController');
const employeesExport = require('../controllers/employeesExport');
const employeesPdfController = require('../controllers/employeesPdfController');
const employeesImport = require('../controllers/employeesImportController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, validateQueryInt, V } = require('../middleware/validate');

// Validation rules
const employeeRules = {
  full_name: [V.required('full_name', 'اسم الموظف'), V.string('full_name', 'الاسم', { min: 2, max: 100 })],
  email: [V.email('email', 'البريد الإلكتروني')],
  phone: [V.phone('phone', 'رقم الهاتف')],
  department_id: [V.number('department_id', 'القسم', { integer: true, min: 1 })],
  hire_date: [V.date('hire_date', 'تاريخ التعيين')],
};

const employeeUpdateRules = { ...employeeRules };
delete employeeUpdateRules.full_name; // not required on update

// Apply authentication and base permission to all routes
router.use(requireAuth);
router.use(requirePermission('employees_view'));

// Export routes
router.get('/voip-lookup', employeesController.voipLookup);
router.get('/export/excel', employeesExport.exportToExcel);
router.get('/export/pdf', employeesPdfController.generateEmployeesReportPDF);

// Import routes
router.get('/import/template', employeesImport.getTemplate);
router.post('/import/preview', requirePermission('employees_manage'), employeesImport.uploadMiddleware, employeesImport.previewImport);
router.post('/import/execute', requirePermission('employees_manage'), employeesImport.uploadMiddleware, employeesImport.executeImport);

/**
 * @swagger
 * /employees:
 *   get:
 *     tags: [Employees]
 *     summary: Get all employees
 *     parameters:
 *       - in: query
 *         name: department_id
 *         schema:
 *           type: integer
 *         description: Filter by department
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of employees
 *   post:
 *     tags: [Employees]
 *     summary: Create a new employee
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [full_name, department_id]
 *             properties:
 *               full_name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               department_id:
 *                 type: integer
 *               hire_date:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Employee created
 */

/**
 * @swagger
 * /employees/{id}:
 *   get:
 *     tags: [Employees]
 *     summary: Get employee by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Employee details
 *       404:
 *         description: Employee not found
 *   put:
 *     tags: [Employees]
 *     summary: Update employee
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
 *               full_name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               department_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Employee updated
 *   delete:
 *     tags: [Employees]
 *     summary: Delete employee
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Employee deleted
 */

// CRUD routes
router.get('/:id/profile', validateId, employeesController.getProfile);
router.get('/', validateQueryInt('department_id'), employeesController.getAll);
router.get('/:id', validateId, employeesController.getById);
router.post('/', requirePermission('employees_manage'), validate(employeeRules), employeesController.create);
router.put('/:id', requirePermission('employees_manage'), validateId, validate(employeeUpdateRules), employeesController.update);
router.delete('/:id', requirePermission('employees_manage'), validateId, employeesController.delete);

module.exports = router;
