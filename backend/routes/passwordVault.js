const express = require('express');
const router = express.Router();
const passwordVaultController = require('../controllers/passwordVaultController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);
router.use(requirePermission('it_password_vault_view'));

const { validate, validateId, V } = require('../middleware/validate');

router.get('/stats', passwordVaultController.getPasswordStats);
router.get('/categories', passwordVaultController.getCategories);
// Folder routes
router.get('/folders', passwordVaultController.getFolders);
router.post('/folders', requirePermission('it_password_vault_manage'), passwordVaultController.createFolder);
router.put('/folders/:id', requirePermission('it_password_vault_manage'), validateId, passwordVaultController.updateFolder);
router.delete('/folders/:id', requirePermission('it_password_vault_manage'), validateId, passwordVaultController.deleteFolder);
router.patch('/:id/move', requirePermission('it_password_vault_manage'), validateId, passwordVaultController.moveToFolder);
router.get('/:id/reveal', validateId, passwordVaultController.revealPassword);
router.get('/:id', validateId, passwordVaultController.getPasswordById);
router.get('/', passwordVaultController.getAllPasswords);
router.post('/', requirePermission('it_password_vault_manage'), validate({
  title:    [V.required('title', 'العنوان'), V.string('title', 'العنوان', { min: 1, max: 200 })],
  username: [V.string('username', 'اسم المستخدم', { max: 200 })],
  password: [V.string('password', 'كلمة المرور', { max: 500 })],
  url:      [V.url('url', 'الرابط')],
  category: [V.string('category', 'التصنيف', { max: 100 })],
  notes:    [V.string('notes', 'ملاحظات', { max: 2000 })],
}), passwordVaultController.createPassword);
router.put('/:id', requirePermission('it_password_vault_manage'), validateId, validate({
  title:    [V.string('title', 'العنوان', { min: 1, max: 200 })],
  username: [V.string('username', 'اسم المستخدم', { max: 200 })],
  password: [V.string('password', 'كلمة المرور', { max: 500 })],
  url:      [V.url('url', 'الرابط')],
  category: [V.string('category', 'التصنيف', { max: 100 })],
  notes:    [V.string('notes', 'ملاحظات', { max: 2000 })],
}), passwordVaultController.updatePassword);
router.delete('/:id', requirePermission('it_password_vault_manage'), validateId, passwordVaultController.deletePassword);

module.exports = router;
