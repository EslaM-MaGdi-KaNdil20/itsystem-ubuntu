const express = require('express');
const router = express.Router();
const networkIPsController = require('../controllers/networkIPsController');
const { validate, validateId, V } = require('../middleware/validate');
const { requireAuth, requirePermission } = require('../middleware/auth');

const ipRules = {
  ip_address: [V.required('ip_address', 'عنوان IP'), V.ip('ip_address', 'عنوان IP')],
  status: [V.enum('status', 'الحالة', ['active', 'reserved', 'available', 'inactive'])],
};

router.use(requireAuth);
router.use(requirePermission('it_network_ips_view'));

router.get('/stats',      networkIPsController.getIPStats);
router.get('/ad-preview', networkIPsController.getADPreview);
router.get('/:id',        validateId, networkIPsController.getIPById);
router.get('/',           networkIPsController.getAllIPs);

router.post('/sync-from-ad', requirePermission('it_network_ips_manage'), networkIPsController.syncFromAD);
router.post('/', requirePermission('it_network_ips_manage'), validate(ipRules), networkIPsController.createIP);
router.put('/:id', requirePermission('it_network_ips_manage'), validateId,
  validate({ ...ipRules, ip_address: [V.ip('ip_address', 'عنوان IP')] }), networkIPsController.updateIP);
router.delete('/:id', requirePermission('it_network_ips_manage'), validateId, networkIPsController.deleteIP);

module.exports = router;
