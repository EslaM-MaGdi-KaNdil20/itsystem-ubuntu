const express = require('express');
const router = express.Router();
const emailAccountsController = require('../controllers/emailAccountsController');
const { requireAuth } = require('../middleware/auth');

router.get('/stats', requireAuth, emailAccountsController.getEmailStats);
router.get('/departments', requireAuth, emailAccountsController.getDepartments);
router.post('/auto-link', requireAuth, emailAccountsController.autoLinkAll);
router.put('/:id/link', requireAuth, emailAccountsController.linkEmployee);
router.delete('/:id/link', requireAuth, emailAccountsController.unlinkEmployee);
router.get('/:id', requireAuth, emailAccountsController.getEmailAccountById);
router.get('/', requireAuth, emailAccountsController.getAllEmailAccounts);
router.post('/', requireAuth, emailAccountsController.createEmailAccount);
router.put('/:id', requireAuth, emailAccountsController.updateEmailAccount);
router.delete('/:id', requireAuth, emailAccountsController.deleteEmailAccount);

module.exports = router;
