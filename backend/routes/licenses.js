const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/licensesController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);
router.use(requirePermission('licenses_view'));

// Stats must come before /:id
router.get('/stats', ctrl.getStats);
router.get('/employee/:employee_id', ctrl.getEmployeeLicenses);

// Licenses CRUD
router.get('/',       ctrl.getAll);
router.get('/:id',    ctrl.getById);
router.post('/',      requirePermission('licenses_manage'), ctrl.create);
router.put('/:id',    requirePermission('licenses_manage'), ctrl.update);
router.delete('/:id', requirePermission('licenses_manage'), ctrl.deleteLicense);

// Assignments
router.post('/assignments/assign',         requirePermission('licenses_manage'), ctrl.assign);
router.put('/assignments/:id/revoke',      requirePermission('licenses_manage'), ctrl.revokeAssignment);
router.delete('/assignments/:id',          requirePermission('licenses_manage'), ctrl.deleteAssignment);

module.exports = router;
