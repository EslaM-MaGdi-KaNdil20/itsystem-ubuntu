const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/maintenanceSchedulesController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('maintenance_view'));

router.get('/', ctrl.getAll);
router.get('/:id', validateId, ctrl.getById);
router.post('/', requirePermission('maintenance_manage'), validate({
  device_id:   [V.required('device_id', 'الجهاز'), V.number('device_id', 'الجهاز', { integer: true, min: 1 })],
  title:       [V.required('title', 'العنوان'), V.string('title', 'العنوان', { min: 2, max: 200 })],
  frequency:   [V.enum('frequency', 'التكرار', ['daily', 'weekly', 'monthly', 'quarterly', 'yearly'])],
  next_due:    [V.date('next_due', 'الموعد القادم')],
}), ctrl.create);
router.put('/:id', requirePermission('maintenance_manage'), validateId, ctrl.update);
router.post('/:id/mark-done', requirePermission('maintenance_manage'), validateId, ctrl.markDone);
router.delete('/:id', requirePermission('maintenance_manage'), validateId, ctrl.delete);

module.exports = router;
