const express = require('express');
const router = express.Router();
const {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory
} = require('../controllers/categoriesController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);
router.use(requirePermission('categories_view'));

router.get('/', getAllCategories);
router.post('/', requirePermission('categories_manage'), createCategory);
router.put('/:id', requirePermission('categories_manage'), updateCategory);
router.delete('/:id', requirePermission('categories_manage'), deleteCategory);

module.exports = router;
