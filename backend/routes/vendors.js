const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/vendorsController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('vendors_view'));

// Stats must come before /:id
router.get('/stats', ctrl.getStats);

// Vendors CRUD
router.get('/',       ctrl.getAll);
router.get('/:id',    validateId, ctrl.getById);
router.post('/',      requirePermission('vendors_manage'), validate({
  name:           [V.required('name', 'اسم المورد'), V.string('name', 'الاسم', { min: 2, max: 255 })],
  contact_person: [V.string('contact_person', 'جهة الاتصال', { max: 255 })],
  email:          [V.email('email', 'البريد الإلكتروني')],
  phone:          [V.string('phone', 'الهاتف', { max: 100 })],
  website:        [V.string('website', 'الموقع', { max: 500 })],
  contract_start: [V.date('contract_start', 'بداية العقد')],
  contract_end:   [V.date('contract_end', 'نهاية العقد')],
  contract_value: [V.number('contract_value', 'قيمة العقد', { min: 0 })],
}), ctrl.create);
router.put('/:id',    requirePermission('vendors_manage'), validateId, validate({
  name:           [V.string('name', 'الاسم', { min: 2, max: 255 })],
  contact_person: [V.string('contact_person', 'جهة الاتصال', { max: 255 })],
  email:          [V.email('email', 'البريد الإلكتروني')],
  phone:          [V.string('phone', 'الهاتف', { max: 100 })],
  website:        [V.string('website', 'الموقع', { max: 500 })],
  contract_start: [V.date('contract_start', 'بداية العقد')],
  contract_end:   [V.date('contract_end', 'نهاية العقد')],
  contract_value: [V.number('contract_value', 'قيمة العقد', { min: 0 })],
}), ctrl.update);
router.delete('/:id', requirePermission('vendors_manage'), validateId, ctrl.deleteVendor);

module.exports = router;
