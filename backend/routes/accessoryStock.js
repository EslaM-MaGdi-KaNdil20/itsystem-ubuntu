const express = require('express');
const router = express.Router();
const stockController = require('../controllers/accessoryStockController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('accessories_view'));

// Export routes
router.get('/export/excel', stockController.exportToExcel);
router.get('/export/pdf', stockController.exportToPDF);

// Accessory types CRUD
router.post('/', requirePermission('accessories_manage'), validate({
  name: [V.required('name', 'اسم الملحق'), V.string('name', 'الاسم', { min: 2, max: 100 })],
}), stockController.createAccessory);
router.put('/:id', requirePermission('accessories_manage'), validateId, stockController.updateAccessory);
router.delete('/:id', requirePermission('accessories_manage'), validateId, stockController.deleteAccessory);

// Stock management
router.get('/stock', stockController.getAllWithStock);
router.get('/stock/summary', stockController.getStockSummary);
router.put('/stock/:id', requirePermission('accessories_manage'), stockController.updateStock);
router.get('/stock/movements', stockController.getStockMovements);

// Standalone accessory assignments
router.get('/assignments', stockController.getAssignments);
router.get('/assignments/employee/:employeeId', stockController.getByEmployee);
router.post('/assign', requirePermission('accessories_manage'), validate({
  accessory_id: [V.required('accessory_id', 'الملحق'), V.number('accessory_id', 'الملحق', { integer: true, min: 1 })],
  employee_id:  [V.required('employee_id', 'الموظف'), V.number('employee_id', 'الموظف', { integer: true, min: 1 })],
  quantity:     [V.number('quantity', 'الكمية', { integer: true, min: 1 })],
}), stockController.assignToEmployee);
router.put('/return/:id', requirePermission('accessories_manage'), stockController.returnAccessory);

module.exports = router;
