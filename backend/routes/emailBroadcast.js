const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/emailBroadcastController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('email_broadcast'));

router.get('/recipients', ctrl.getRecipients);
router.get('/departments', ctrl.getDepartments);
router.get('/history', ctrl.getHistory);
router.post('/send', validate({
  subject: [V.required('subject', 'الموضوع'), V.string('subject', 'الموضوع', { min: 2, max: 200 })],
  body:    [V.required('body', 'محتوى الرسالة'), V.string('body', 'المحتوى', { min: 1, max: 10000 })],
}), ctrl.sendBroadcast);

module.exports = router;
