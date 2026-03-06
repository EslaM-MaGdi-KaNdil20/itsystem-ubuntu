const express = require('express');
const router  = express.Router();
const { requireAuth } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');
const ctrl = require('../controllers/onboardingController');

// Settings
router.get('/settings',         requireAuth, ctrl.getSettings);
router.put('/settings',         requireAuth, ctrl.updateSettings);

// Templates
router.get('/templates',        requireAuth, ctrl.getTemplates);
router.post('/templates',       requireAuth, ctrl.createTemplate);
router.put('/templates/:id',    requireAuth, validateId, ctrl.updateTemplate);
router.delete('/templates/:id', requireAuth, validateId, ctrl.deleteTemplate);

// Requests history
router.get('/requests',         requireAuth, ctrl.getRequests);
router.get('/requests/:id',     requireAuth, ctrl.getRequest);

// Preview (name → email/username)
router.get('/preview',          requireAuth, ctrl.preview);

// Execute onboarding
router.post('/execute',         requireAuth, validate({
  full_name: [V.required('full_name', 'الاسم الكامل'), V.string('full_name', 'الاسم', { min: 2, max: 100 })],
}), ctrl.execute);

module.exports = router;
