const express = require('express');
const router = express.Router();
const accessoriesController = require('../controllers/accessoriesController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('accessories_view'));

// Get all accessories
router.get('/', accessoriesController.getAll);

// Get accessories by assignment
router.get('/assignment/:assignmentId', accessoriesController.getByAssignment);

// Add accessory to assignment
router.post('/assignment', requirePermission('accessories_manage'), accessoriesController.addToAssignment);

// Add multiple accessories to assignment
router.post('/assignment/bulk', requirePermission('accessories_manage'), accessoriesController.addMultipleToAssignment);

// Mark accessory as returned
router.put('/return/:id', requirePermission('accessories_manage'), accessoriesController.markReturned);

// Create new accessory type
router.post('/', requirePermission('accessories_manage'), validate({
  name: [V.required('name', 'اسم الملحق'), V.string('name', 'الاسم', { min: 2, max: 100 })],
}), accessoriesController.create);

// Update accessory type
router.put('/:id', requirePermission('accessories_manage'), validateId, accessoriesController.update);

// Remove accessory from assignment
router.delete('/assignment/:id', requirePermission('accessories_manage'), accessoriesController.removeFromAssignment);

module.exports = router;
