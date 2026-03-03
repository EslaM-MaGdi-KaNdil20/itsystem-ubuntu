const express = require('express');
const router = express.Router();
const serversController = require('../controllers/serversController');
const { validate, validateId, V } = require('../middleware/validate');

const serverRules = {
  name: [V.required('name', 'اسم السيرفر'), V.string('name', 'الاسم', { min: 1, max: 100 })],
  ip_address: [V.ip('ip_address', 'عنوان IP')],
  status: [V.enum('status', 'الحالة', ['active', 'inactive', 'maintenance'])],
};

router.get('/stats', serversController.getServerStats);
router.post('/import-from-proxmox', serversController.importFromProxmox);
router.get('/:id', validateId, serversController.getServerById);
router.get('/', serversController.getAllServers);
router.post('/', validate(serverRules), serversController.createServer);
router.put('/:id', validateId, validate({ ...serverRules, name: [V.string('name', 'الاسم', { min: 1, max: 100 })] }), serversController.updateServer);
router.delete('/:id', validateId, serversController.deleteServer);

module.exports = router;
