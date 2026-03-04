const express = require('express');
const router = express.Router();
const passwordVaultController = require('../controllers/passwordVaultController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);
router.use(requirePermission('it_password_vault_view'));

router.get('/stats', passwordVaultController.getPasswordStats);
router.get('/categories', passwordVaultController.getCategories);
router.get('/:id', passwordVaultController.getPasswordById);
router.get('/', passwordVaultController.getAllPasswords);
router.post('/', requirePermission('it_password_vault_manage'), passwordVaultController.createPassword);
router.put('/:id', requirePermission('it_password_vault_manage'), passwordVaultController.updatePassword);
router.delete('/:id', requirePermission('it_password_vault_manage'), passwordVaultController.deletePassword);

module.exports = router;
