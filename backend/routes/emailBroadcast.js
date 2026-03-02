const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/emailBroadcastController');
const { requireAuth } = require('../middleware/auth');

router.get('/recipients', requireAuth, ctrl.getRecipients);
router.get('/departments', requireAuth, ctrl.getDepartments);
router.get('/history', requireAuth, ctrl.getHistory);
router.post('/send', requireAuth, ctrl.sendBroadcast);

module.exports = router;
