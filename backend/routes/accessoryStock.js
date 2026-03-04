const express = require('express');
const router = express.Router();
const stockController = require('../controllers/accessoryStockController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);
router.use(requirePermission('accessories_view'));

// Export routes
router.get('/export/excel', stockController.exportToExcel);
router.get('/export/pdf', stockController.exportToPDF);

// Accessory types CRUD
router.post('/', requirePermission('accessories_manage'), stockController.createAccessory);
router.put('/:id', requirePermission('accessories_manage'), stockController.updateAccessory);
router.delete('/:id', requirePermission('accessories_manage'), stockController.deleteAccessory);

// Stock management
router.get('/stock', stockController.getAllWithStock);
router.get('/stock/summary', stockController.getStockSummary);
router.put('/stock/:id', requirePermission('accessories_manage'), stockController.updateStock);
router.get('/stock/movements', stockController.getStockMovements);

// Standalone accessory assignments
router.get('/assignments', stockController.getAssignments);
router.get('/assignments/employee/:employeeId', stockController.getByEmployee);
router.post('/assign', requirePermission('accessories_manage'), stockController.assignToEmployee);
router.put('/return/:id', requirePermission('accessories_manage'), stockController.returnAccessory);

module.exports = router;
