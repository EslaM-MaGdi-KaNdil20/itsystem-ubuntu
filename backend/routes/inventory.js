const express = require('express');
const router = express.Router();
const {
  addStockMovement,
  getStockMovements,
  getInventorySummary
} = require('../controllers/inventoryController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);
router.use(requirePermission('products_view'));

router.post('/movement', requirePermission('products_manage'), addStockMovement);
router.get('/movements', getStockMovements);
router.get('/summary', getInventorySummary);

module.exports = router;
