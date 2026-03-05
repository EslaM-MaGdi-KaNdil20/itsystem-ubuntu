const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/notificationsController');

router.get('/unread-count', requireAuth, ctrl.getUnreadCount);
router.get('/:id/context',  requireAuth, ctrl.getContext);
router.get('/',             requireAuth, ctrl.getAll);
router.put('/read-all',     requireAuth, ctrl.markAllRead);
router.put('/:id/read',     requireAuth, ctrl.markRead);
router.delete('/clear-read',requireAuth, ctrl.clearRead);

module.exports = router;
