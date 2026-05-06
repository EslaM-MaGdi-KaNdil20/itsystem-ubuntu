const express = require('express');
const router  = express.Router();
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');
const ctrl = require('../controllers/onboardingController');

// Settings
router.get('/settings',         requireAuth, requirePermission('onboarding_view'),   ctrl.getSettings);
router.put('/settings',         requireAuth, requirePermission('onboarding_manage'), ctrl.updateSettings);

// Templates
router.get('/templates',        requireAuth, requirePermission('onboarding_view'),   ctrl.getTemplates);
router.post('/templates',       requireAuth, requirePermission('onboarding_manage'), ctrl.createTemplate);
router.put('/templates/:id',    requireAuth, requirePermission('onboarding_manage'), validateId, ctrl.updateTemplate);
router.delete('/templates/:id', requireAuth, requirePermission('onboarding_manage'), validateId, ctrl.deleteTemplate);

// Requests history
router.get('/requests',         requireAuth, requirePermission('onboarding_view'),   ctrl.getRequests);
router.get('/requests/:id',     requireAuth, requirePermission('onboarding_view'),   ctrl.getRequest);

// Preview (name → email/username)
router.get('/preview',          requireAuth, requirePermission('onboarding_view'),   ctrl.preview);

// Execute onboarding
router.post('/execute',         requireAuth, requirePermission('onboarding_manage'), validate({
  full_name: [V.required('full_name', 'الاسم الكامل'), V.string('full_name', 'الاسم', { min: 2, max: 100 })],
}), ctrl.execute);

module.exports = router;
