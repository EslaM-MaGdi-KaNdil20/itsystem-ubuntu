const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/nvrController');
const { generateNVRReportPDF } = require('../controllers/nvrPdfController');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', ctrl.listDevices);
router.post('/', ctrl.addDevice);
router.put('/:id', ctrl.updateDevice);
router.delete('/:id', ctrl.deleteDevice);

router.get('/alerts', ctrl.getAlerts);
router.patch('/alerts/:alertId/resolve', ctrl.resolveAlert);

router.get('/export/pdf', generateNVRReportPDF);

router.get('/:id/status', ctrl.getLiveStatus);
router.get('/:id/channels', ctrl.getChannels);
router.get('/:id/hdd', ctrl.getHDDs);
router.get('/:id/recording', ctrl.getRecordingStatus);

module.exports = router;
