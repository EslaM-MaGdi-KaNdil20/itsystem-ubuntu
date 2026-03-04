const express = require('express');
const router = express.Router();
const maintenanceController = require('../controllers/maintenanceController');
const maintenanceTypesController = require('../controllers/maintenanceTypesController');
const { generateMaintenancePDF } = require('../controllers/maintenancePdfController');
const { requireAuth, requirePermission } = require('../middleware/auth');

// Apply authentication and base permission to all routes
router.use(requireAuth);
router.use(requirePermission('maintenance_view'));

// ── Maintenance Types CRUD ──
router.get('/types', maintenanceTypesController.getAll);
router.post('/types', requirePermission('maintenance_manage'), maintenanceTypesController.create);
router.delete('/types/:id', requirePermission('maintenance_manage'), maintenanceTypesController.delete);

// Stats and reports
router.get('/stats', maintenanceController.getStats);
router.get('/monthly-report', maintenanceController.getMonthlyReport);
router.get('/export/pdf', generateMaintenancePDF);

const { validate, validateId, V } = require('../middleware/validate');

const maintenanceRules = {
  device_id: [V.required('device_id', 'الجهاز'), V.number('device_id', 'الجهاز', { integer: true, min: 1 })],
  // maintenance_type: free text — managed via maintenance_types table
  status: [V.enum('status', 'الحالة', ['pending', 'in_progress', 'completed', 'cancelled'])],
  cost: [V.number('cost', 'التكلفة', { min: 0 })],
  start_date: [V.date('start_date', 'تاريخ البدء')],
  end_date: [V.date('end_date', 'تاريخ الانتهاء')],
};

// CRUD
router.get('/', maintenanceController.getAll);
router.get('/:id', validateId, maintenanceController.getById);
router.post('/', requirePermission('maintenance_manage'), validate(maintenanceRules), maintenanceController.create);
router.put('/:id', requirePermission('maintenance_manage'), validateId, validate({ ...maintenanceRules, device_id: [V.number('device_id', 'الجهاز', { integer: true, min: 1 })] }), maintenanceController.update);
router.delete('/:id', requirePermission('maintenance_manage'), validateId, maintenanceController.delete);

module.exports = router;
