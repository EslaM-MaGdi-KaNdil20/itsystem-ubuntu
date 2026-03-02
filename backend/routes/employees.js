const express = require('express');
const router = express.Router();
const employeesController = require('../controllers/employeesController');
const employeesExport = require('../controllers/employeesExport');
const employeesPdfController = require('../controllers/employeesPdfController');
const employeesImport = require('../controllers/employeesImportController');
const { requireAuth } = require('../middleware/auth');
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

// Apply authentication to all routes
router.use(requireAuth);

// Export routes
router.get('/export/excel', employeesExport.exportToExcel);
router.get('/export/pdf', employeesPdfController.generateEmployeesReportPDF);

// Import routes
router.get('/import/template', employeesImport.getTemplate);
router.post('/import/preview', employeesImport.uploadMiddleware, employeesImport.previewImport);
router.post('/import/execute', employeesImport.uploadMiddleware, employeesImport.executeImport);

// CRUD routes
router.get('/:id/profile', validateId, employeesController.getProfile);
router.get('/', validateQueryInt('department_id'), employeesController.getAll);
router.get('/:id', validateId, employeesController.getById);
router.post('/', validate(employeeRules), employeesController.create);
router.put('/:id', validateId, validate(employeeUpdateRules), employeesController.update);
router.delete('/:id', validateId, employeesController.delete);

module.exports = router;
