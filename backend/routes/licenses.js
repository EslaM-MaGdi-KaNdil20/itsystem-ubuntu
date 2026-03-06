const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/licensesController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('licenses_view'));

// Stats must come before /:id
router.get('/stats', ctrl.getStats);
router.get('/employee/:employee_id', ctrl.getEmployeeLicenses);

// Licenses CRUD
router.get('/',       ctrl.getAll);
router.get('/:id',    validateId, ctrl.getById);
router.post('/',      requirePermission('licenses_manage'), validate({
  name:        [V.required('name', 'اسم الترخيص'), V.string('name', 'الاسم', { min: 2, max: 200 })],
  vendor:      [V.string('vendor', 'المورد', { max: 200 })],
  license_key: [V.string('license_key', 'مفتاح الترخيص', { max: 500 })],
  total_seats: [V.number('total_seats', 'عدد المقاعد', { integer: true, min: 1 })],
  expiry_date: [V.date('expiry_date', 'تاريخ الانتهاء')],
}), ctrl.create);
router.put('/:id',    requirePermission('licenses_manage'), validateId, validate({
  name:        [V.string('name', 'الاسم', { min: 2, max: 200 })],
  vendor:      [V.string('vendor', 'المورد', { max: 200 })],
  license_key: [V.string('license_key', 'مفتاح الترخيص', { max: 500 })],
  total_seats: [V.number('total_seats', 'عدد المقاعد', { integer: true, min: 1 })],
  expiry_date: [V.date('expiry_date', 'تاريخ الانتهاء')],
}), ctrl.update);
router.delete('/:id', requirePermission('licenses_manage'), validateId, ctrl.deleteLicense);

// Assignments
router.post('/assignments/assign',         requirePermission('licenses_manage'), validate({
  license_id:  [V.required('license_id', 'الترخيص'), V.number('license_id', 'الترخيص', { integer: true, min: 1 })],
  employee_id: [V.required('employee_id', 'الموظف'), V.number('employee_id', 'الموظف', { integer: true, min: 1 })],
}), ctrl.assign);
router.put('/assignments/:id/revoke',      requirePermission('licenses_manage'), validateId, ctrl.revokeAssignment);
router.delete('/assignments/:id',          requirePermission('licenses_manage'), validateId, ctrl.deleteAssignment);

module.exports = router;
