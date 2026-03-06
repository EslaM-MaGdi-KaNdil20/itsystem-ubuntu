const express = require('express');
const router = express.Router();
const {
  getAllProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getLowStockProducts,
  exportToExcel,
  exportToPDF
} = require('../controllers/productsController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

// Apply auth and base permission to all routes
router.use(requireAuth);
router.use(requirePermission('products_view'));

router.get('/', getAllProducts);
router.get('/export/excel', exportToExcel);
router.get('/export/pdf', exportToPDF);
router.get('/low-stock', getLowStockProducts);
router.get('/:id', validateId, getProduct);
router.post('/', requirePermission('products_manage'), validate({
  name:     [V.required('name', 'اسم المنتج'), V.string('name', 'الاسم', { min: 2, max: 200 })],
  sku:      [V.string('sku', 'رمز المنتج', { max: 50 })],
  quantity: [V.number('quantity', 'الكمية', { integer: true, min: 0 })],
  price:    [V.number('price', 'السعر', { min: 0 })],
}), createProduct);
router.put('/:id', requirePermission('products_manage'), validateId, updateProduct);
router.delete('/:id', requirePermission('products_manage'), validateId, deleteProduct);

module.exports = router;
