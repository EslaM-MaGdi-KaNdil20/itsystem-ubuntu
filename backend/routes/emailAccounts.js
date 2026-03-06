const express = require('express');
const router = express.Router();
const emailAccountsController = require('../controllers/emailAccountsController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('it_email_accounts_view'));

router.get('/stats', emailAccountsController.getEmailStats);
router.get('/departments', emailAccountsController.getDepartments);
router.post('/auto-link', requirePermission('it_email_accounts_manage'), emailAccountsController.autoLinkAll);
router.put('/:id/link', requirePermission('it_email_accounts_manage'), emailAccountsController.linkEmployee);
router.delete('/:id/link', requirePermission('it_email_accounts_manage'), emailAccountsController.unlinkEmployee);
router.get('/:id', validateId, emailAccountsController.getEmailAccountById);
router.get('/', emailAccountsController.getAllEmailAccounts);
router.post('/', requirePermission('it_email_accounts_manage'), validate({
  email: [V.required('email', 'البريد'), V.email('email', 'البريد')],
}), emailAccountsController.createEmailAccount);
router.put('/:id', requirePermission('it_email_accounts_manage'), validateId, emailAccountsController.updateEmailAccount);
router.delete('/:id', requirePermission('it_email_accounts_manage'), validateId, emailAccountsController.deleteEmailAccount);

module.exports = router;
