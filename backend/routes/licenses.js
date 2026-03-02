const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/licensesController');
const { requireAuth } = require('../middleware/auth');

// Stats must come before /:id
router.get('/stats', requireAuth, ctrl.getStats);
router.get('/employee/:employee_id', requireAuth, ctrl.getEmployeeLicenses);

// Licenses CRUD
router.get('/',       requireAuth, ctrl.getAll);
router.get('/:id',    requireAuth, ctrl.getById);
router.post('/',      requireAuth, ctrl.create);
router.put('/:id',    requireAuth, ctrl.update);
router.delete('/:id', requireAuth, ctrl.deleteLicense);

// Assignments
router.post('/assignments/assign',         requireAuth, ctrl.assign);
router.put('/assignments/:id/revoke',      requireAuth, ctrl.revokeAssignment);
router.delete('/assignments/:id',          requireAuth, ctrl.deleteAssignment);

module.exports = router;
