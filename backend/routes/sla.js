const express = require('express');
const router = express.Router();
const slaController = require('../controllers/slaController');
const { requireAuth } = require('../middleware/auth');

// All SLA routes require authentication
router.get('/policies', requireAuth, slaController.getAllPolicies);
router.put('/policies/:id', requireAuth, slaController.updatePolicy);
router.get('/stats', requireAuth, slaController.getStats);
router.get('/breaches', requireAuth, slaController.getBreaches);

module.exports = router;
