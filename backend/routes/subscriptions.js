const express = require('express');
const router = express.Router();
const subscriptionsController = require('../controllers/subscriptionsController');
const subscriptionsPdfController = require('../controllers/subscriptionsPdfController');
const { validate, validateId, V } = require('../middleware/validate');
const { requireAuth, requirePermission } = require('../middleware/auth');

const subRules = {
  name: [V.required('name', 'اسم الاشتراك'), V.string('name', 'الاسم', { min: 2, max: 200 })],
  billing_cycle: [V.enum('billing_cycle', 'دورة الدفع', ['monthly', 'yearly', 'one-time', 'quarterly'])],
  cost: [V.number('cost', 'التكلفة', { min: 0 })],
  status: [V.enum('status', 'الحالة', ['active', 'inactive', 'cancelled', 'expired'])],
  start_date: [V.date('start_date', 'تاريخ البدء')],
  end_date: [V.date('end_date', 'تاريخ الانتهاء')],
  renewal_url: [V.url('renewal_url', 'رابط التجديد')],
};

router.use(requireAuth);
router.use(requirePermission('it_subscriptions_view'));

/**
 * @swagger
 * /subscriptions:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Get all subscriptions
 *     responses:
 *       200:
 *         description: List of subscriptions
 *   post:
 *     tags: [Subscriptions]
 *     summary: Create a subscription
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *               billing_cycle:
 *                 type: string
 *                 enum: [monthly, yearly, one-time, quarterly]
 *               cost:
 *                 type: number
 *               status:
 *                 type: string
 *                 enum: [active, inactive, cancelled, expired]
 *               start_date:
 *                 type: string
 *                 format: date
 *               end_date:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Subscription created
 *
 * /subscriptions/stats:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Get subscription statistics
 *     responses:
 *       200:
 *         description: Subscription stats
 *
 * /subscriptions/{id}:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Get subscription by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Subscription details
 *   put:
 *     tags: [Subscriptions]
 *     summary: Update subscription
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Subscription updated
 *   delete:
 *     tags: [Subscriptions]
 *     summary: Delete subscription
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Subscription deleted
 */

router.get('/export/pdf', subscriptionsPdfController.generateSubscriptionsPDF);
router.get('/stats', subscriptionsController.getSubscriptionStats);
router.get('/expiring', subscriptionsController.getExpiringSubscriptions);
router.get('/:id', validateId, subscriptionsController.getSubscriptionById);
router.get('/', subscriptionsController.getAllSubscriptions);
router.post('/', requirePermission('it_subscriptions_manage'), validate(subRules), subscriptionsController.createSubscription);
router.put('/:id', requirePermission('it_subscriptions_manage'), validateId, validate({ ...subRules, name: [V.string('name', 'الاسم', { min: 2, max: 200 })] }), subscriptionsController.updateSubscription);
router.delete('/:id', requirePermission('it_subscriptions_manage'), validateId, subscriptionsController.deleteSubscription);

module.exports = router;
