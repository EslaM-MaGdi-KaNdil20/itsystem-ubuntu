const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/maintenanceSchedulesController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);
router.use(requirePermission('maintenance_view'));

router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.post('/', requirePermission('maintenance_manage'), ctrl.create);
router.put('/:id', requirePermission('maintenance_manage'), ctrl.update);
router.post('/:id/mark-done', requirePermission('maintenance_manage'), ctrl.markDone);
router.delete('/:id', requirePermission('maintenance_manage'), ctrl.delete);

module.exports = router;
