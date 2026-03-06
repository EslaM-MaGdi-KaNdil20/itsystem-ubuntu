const express = require('express');
const router = express.Router();
const {
  addStockMovement,
  getStockMovements,
  getInventorySummary
} = require('../controllers/inventoryController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('products_view'));

router.post('/movement', requirePermission('products_manage'), validate({
  product_id: [V.required('product_id', 'المنتج'), V.number('product_id', 'المنتج', { integer: true, min: 1 })],
  quantity:   [V.required('quantity', 'الكمية'), V.number('quantity', 'الكمية', { integer: true })],
  type:       [V.required('type', 'النوع'), V.enum('type', 'النوع', ['in', 'out', 'adjustment'])],
}), addStockMovement);
router.get('/movements', getStockMovements);
router.get('/summary', getInventorySummary);

module.exports = router;
