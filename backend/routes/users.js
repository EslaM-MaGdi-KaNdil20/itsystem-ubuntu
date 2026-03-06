const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');
const ctrl = require('../controllers/usersController');

// Only super_admin can manage users
const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'هذه الصفحة للسوبر ادمن فقط' });
  }
  next();
};

router.use(requireAuth);
router.use(requireSuperAdmin);

/**
 * @swagger
 * /users:
 *   get:
 *     tags: [Users]
 *     summary: Get all users (super_admin only)
 *     responses:
 *       200:
 *         description: List of system users
 *   post:
 *     tags: [Users]
 *     summary: Create a new user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, email, password, role]
 *             properties:
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [super_admin, admin, support, user]
 *     responses:
 *       201:
 *         description: User created
 *
 * /users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Get user by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: User details
 *   put:
 *     tags: [Users]
 *     summary: Update user
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: User updated
 *   delete:
 *     tags: [Users]
 *     summary: Delete user
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: User deleted
 *
 * /users/{id}/permissions:
 *   put:
 *     tags: [Users]
 *     summary: Update user permissions
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               permissions:
 *                 type: object
 *     responses:
 *       200:
 *         description: Permissions updated
 */

router.get('/',                       ctrl.getAll);
router.get('/:id',                    validateId, ctrl.getOne);
router.post('/',                      validate({
  username: [V.required('username', 'اسم المستخدم'), V.string('username', 'اسم المستخدم', { min: 3, max: 50 })],
  email:    [V.required('email', 'البريد'), V.email('email', 'البريد')],
  password: [V.required('password', 'كلمة المرور'), V.password('password', 'كلمة المرور', { min: 6 })],
  role:     [V.required('role', 'الدور'), V.enum('role', 'الدور', ['super_admin', 'admin', 'support', 'user'])],
  full_name:[V.string('full_name', 'الاسم الكامل', { max: 100 })],
}), ctrl.create);
router.put('/:id',                    validateId, validate({
  email:    [V.email('email', 'البريد')],
  role:     [V.enum('role', 'الدور', ['super_admin', 'admin', 'support', 'user'])],
  full_name:[V.string('full_name', 'الاسم الكامل', { max: 100 })],
}), ctrl.update);
router.put('/:id/permissions',        validateId, ctrl.updatePermissions);
router.put('/:id/change-password',    validateId, validate({
  password: [V.required('password', 'كلمة المرور'), V.password('password', 'كلمة المرور', { min: 6 })],
}), ctrl.changePassword);
router.delete('/:id',                 validateId, ctrl.remove);

module.exports = router;
