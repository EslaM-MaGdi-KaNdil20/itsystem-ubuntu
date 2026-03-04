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

router.get('/export/pdf', subscriptionsPdfController.generateSubscriptionsPDF);
router.get('/stats', subscriptionsController.getSubscriptionStats);
router.get('/expiring', subscriptionsController.getExpiringSubscriptions);
router.get('/:id', validateId, subscriptionsController.getSubscriptionById);
router.get('/', subscriptionsController.getAllSubscriptions);
router.post('/', requirePermission('it_subscriptions_manage'), validate(subRules), subscriptionsController.createSubscription);
router.put('/:id', requirePermission('it_subscriptions_manage'), validateId, validate({ ...subRules, name: [V.string('name', 'الاسم', { min: 2, max: 200 })] }), subscriptionsController.updateSubscription);
router.delete('/:id', requirePermission('it_subscriptions_manage'), validateId, subscriptionsController.deleteSubscription);

module.exports = router;
