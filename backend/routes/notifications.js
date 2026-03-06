const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { validateId } = require('../middleware/validate');
const ctrl = require('../controllers/notificationsController');

router.get('/unread-count', requireAuth, ctrl.getUnreadCount);
router.get('/:id/context',  requireAuth, validateId, ctrl.getContext);
router.get('/',             requireAuth, ctrl.getAll);
router.put('/read-all',     requireAuth, ctrl.markAllRead);
router.put('/:id/read',     requireAuth, validateId, ctrl.markRead);
router.delete('/clear-read',requireAuth, ctrl.clearRead);

module.exports = router;
