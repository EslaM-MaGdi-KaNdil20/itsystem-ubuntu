const express = require('express');
const router = express.Router();
const networkIPsController = require('../controllers/networkIPsController');
const { validate, validateId, V } = require('../middleware/validate');

const ipRules = {
  ip_address: [V.required('ip_address', 'عنوان IP'), V.ip('ip_address', 'عنوان IP')],
  status: [V.enum('status', 'الحالة', ['active', 'reserved', 'available', 'inactive'])],
};

router.get('/stats', networkIPsController.getIPStats);
router.get('/:id', validateId, networkIPsController.getIPById);
router.get('/', networkIPsController.getAllIPs);
router.post('/', validate(ipRules), networkIPsController.createIP);
router.put('/:id', validateId, validate({ ...ipRules, ip_address: [V.ip('ip_address', 'عنوان IP')] }), networkIPsController.updateIP);
router.delete('/:id', validateId, networkIPsController.deleteIP);

module.exports = router;
