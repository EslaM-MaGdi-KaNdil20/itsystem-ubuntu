const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/offboardingController');
const { requireAuth } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

router.get('/',                                 requireAuth, ctrl.getAll);
router.get('/employee/:employeeId',             requireAuth, ctrl.getOrCreate);
router.get('/:id',                              requireAuth, validateId, ctrl.getOne);
router.put('/:checklistId/items/:itemId',       requireAuth, ctrl.updateItem);
router.post('/:checklistId/items',              requireAuth, validate({
  task: [V.required('task', 'المهمة'), V.string('task', 'المهمة', { min: 2, max: 200 })],
}), ctrl.addItem);
router.put('/:id/complete',                     requireAuth, validateId, ctrl.complete);
router.delete('/:id',                           requireAuth, validateId, ctrl.deleteChecklist);

module.exports = router;
