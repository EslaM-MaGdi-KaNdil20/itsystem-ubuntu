const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/attendanceController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, V } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('attendance_view'));

// Devices
router.get('/devices', ctrl.getDevices);
router.post('/devices', requirePermission('attendance_manage'), validate({
  name:       [V.required('name', 'اسم الجهاز'), V.string('name', 'الاسم', { min: 2, max: 100 })],
  ip_address: [V.required('ip_address', 'عنوان IP'), V.ip('ip_address', 'IP')],
}), ctrl.addDevice);
router.put('/devices/:id', requirePermission('attendance_manage'), validateId, ctrl.updateDevice);
router.delete('/devices/:id', requirePermission('attendance_manage'), validateId, ctrl.deleteDevice);
router.post('/devices/test', requirePermission('attendance_manage'), ctrl.testConnection);

// Sync
router.post('/devices/:device_id/sync-users', requirePermission('attendance_manage'), ctrl.syncUsers);
router.post('/devices/:device_id/sync-attendance', requirePermission('attendance_manage'), ctrl.syncAttendance);

// Mappings
router.get('/devices/:device_id/mappings', ctrl.getMappings);
router.put('/mappings/:mapping_id', requirePermission('attendance_manage'), ctrl.mapUser);
router.post('/bulk-sync-codes', requirePermission('attendance_manage'), ctrl.bulkSyncCodes);
router.post('/bulk-auto-map',  requirePermission('attendance_manage'), ctrl.bulkAutoMap);

// Attendance data
router.get('/logs', ctrl.getAttendance);
router.get('/stats', ctrl.getAttendanceStats);
router.get('/daily-report', ctrl.getDailyReport);

module.exports = router;
