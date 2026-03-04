const express = require('express');
const router = express.Router();
const departmentsController = require('../controllers/departmentsController');
const departmentsExport = require('../controllers/departmentsExport');
const departmentsImport = require('../controllers/departmentsImportController');
const { requireAuth, requirePermission } = require('../middleware/auth');

// Apply auth and base permission to all routes
router.use(requireAuth);
router.use(requirePermission('departments_view'));

// Export routes
router.get('/export/excel', departmentsExport.exportToExcel);

// Import routes
router.get('/import/template', departmentsImport.getTemplate);
router.post('/import/preview', requirePermission('departments_manage'), departmentsImport.uploadMiddleware, departmentsImport.previewImport);
router.post('/import/execute', requirePermission('departments_manage'), departmentsImport.uploadMiddleware, departmentsImport.executeImport);

// CRUD routes
router.get('/', departmentsController.getAll);
router.get('/:id', departmentsController.getById);
router.post('/', requirePermission('departments_manage'), departmentsController.create);
router.put('/:id', requirePermission('departments_manage'), departmentsController.update);
router.delete('/:id', requirePermission('departments_manage'), departmentsController.delete);

module.exports = router;
