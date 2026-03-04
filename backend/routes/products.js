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

// Apply auth and base permission to all routes
router.use(requireAuth);
router.use(requirePermission('products_view'));

router.get('/', getAllProducts);
router.get('/export/excel', exportToExcel);
router.get('/export/pdf', exportToPDF);
router.get('/low-stock', getLowStockProducts);
router.get('/:id', getProduct);
router.post('/', requirePermission('products_manage'), createProduct);
router.put('/:id', requirePermission('products_manage'), updateProduct);
router.delete('/:id', requirePermission('products_manage'), deleteProduct);

module.exports = router;
