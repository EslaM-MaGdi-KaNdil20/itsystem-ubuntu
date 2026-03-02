const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/maintenanceSchedulesController');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.post('/:id/mark-done', ctrl.markDone);
router.delete('/:id', ctrl.delete);

module.exports = router;
