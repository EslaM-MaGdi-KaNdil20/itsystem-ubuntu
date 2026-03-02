const express = require('express');
const router = express.Router();
const maintenanceController = require('../controllers/maintenanceController');
const { generateMaintenancePDF } = require('../controllers/maintenancePdfController');
const { requireAuth } = require('../middleware/auth');

// Apply authentication to all routes
router.use(requireAuth);

// Stats and reports
router.get('/stats', maintenanceController.getStats);
router.get('/monthly-report', maintenanceController.getMonthlyReport);
router.get('/export/pdf', generateMaintenancePDF);

const { validate, validateId, V } = require('../middleware/validate');

const maintenanceRules = {
  device_id: [V.required('device_id', 'الجهاز'), V.number('device_id', 'الجهاز', { integer: true, min: 1 })],
  maintenance_type: [V.enum('maintenance_type', 'نوع الصيانة', ['preventive', 'corrective', 'upgrade', 'inspection'])],
  status: [V.enum('status', 'الحالة', ['pending', 'in_progress', 'completed', 'cancelled'])],
  cost: [V.number('cost', 'التكلفة', { min: 0 })],
  start_date: [V.date('start_date', 'تاريخ البدء')],
  end_date: [V.date('end_date', 'تاريخ الانتهاء')],
};

// CRUD
router.get('/', maintenanceController.getAll);
router.get('/:id', validateId, maintenanceController.getById);
router.post('/', validate(maintenanceRules), maintenanceController.create);
router.put('/:id', validateId, validate({ ...maintenanceRules, device_id: [V.number('device_id', 'الجهاز', { integer: true, min: 1 })] }), maintenanceController.update);
router.delete('/:id', validateId, maintenanceController.delete);

module.exports = router;
