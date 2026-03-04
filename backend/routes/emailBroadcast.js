const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/emailBroadcastController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);
router.use(requirePermission('email_broadcast'));

router.get('/recipients', ctrl.getRecipients);
router.get('/departments', ctrl.getDepartments);
router.get('/history', ctrl.getHistory);
router.post('/send', ctrl.sendBroadcast);

module.exports = router;
