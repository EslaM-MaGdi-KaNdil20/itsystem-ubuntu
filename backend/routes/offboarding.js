const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/offboardingController');
const { requireAuth } = require('../middleware/auth');

router.get('/',                                 requireAuth, ctrl.getAll);
router.get('/employee/:employeeId',             requireAuth, ctrl.getOrCreate);
router.get('/:id',                              requireAuth, ctrl.getOne);
router.put('/:checklistId/items/:itemId',       requireAuth, ctrl.updateItem);
router.post('/:checklistId/items',              requireAuth, ctrl.addItem);
router.put('/:id/complete',                     requireAuth, ctrl.complete);
router.delete('/:id',                           requireAuth, ctrl.deleteChecklist);

module.exports = router;
