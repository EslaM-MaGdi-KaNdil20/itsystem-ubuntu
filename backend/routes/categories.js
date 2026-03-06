const express = require('express');
const router = express.Router();
const {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory
} = require('../controllers/categoriesController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('categories_view'));

router.get('/', getAllCategories);
router.post('/', requirePermission('categories_manage'), validate({
  name_ar: [V.required('name_ar', 'اسم التصنيف بالعربي'), V.string('name_ar', 'الاسم العربي', { min: 2, max: 100 })],
}), createCategory);
router.put('/:id', requirePermission('categories_manage'), validateId, validate({
  name_ar: [V.required('name_ar', 'اسم التصنيف بالعربي'), V.string('name_ar', 'الاسم العربي', { min: 2, max: 100 })],
}), updateCategory);
router.delete('/:id', requirePermission('categories_manage'), validateId, deleteCategory);

module.exports = router;
