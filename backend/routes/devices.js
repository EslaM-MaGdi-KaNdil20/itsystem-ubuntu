const express = require('express');
const router = express.Router();
const devicesController = require('../controllers/devicesController');
const devicesPdfController = require('../controllers/devicesPdfController');
const devicesImportController = require('../controllers/devicesImportController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validate, validateId, validateQueryInt, V } = require('../middleware/validate');

// Validation rules
const deviceRules = {
  device_type_id: [V.required('device_type_id', 'نوع الجهاز'), V.number('device_type_id', 'نوع الجهاز', { integer: true, min: 1 })],
  brand: [V.string('brand', 'الماركة', { max: 100 })],
  model: [V.string('model', 'الموديل', { max: 100 })],
  serial_number: [V.string('serial_number', 'الرقم التسلسلي', { max: 100 })],
  asset_tag: [V.string('asset_tag', 'رمز الأصل', { max: 50 })],
  status: [V.enum('status', 'الحالة', ['active', 'inactive', 'maintenance', 'retired'])],
  purchase_date: [V.date('purchase_date', 'تاريخ الشراء')],
  warranty_end: [V.date('warranty_end', 'نهاية الضمان')],
};

const assignRules = {
  device_id: [V.required('device_id', 'الجهاز'), V.number('device_id', 'الجهاز', { integer: true, min: 1 })],
  employee_id: [V.required('employee_id', 'الموظف'), V.number('employee_id', 'الموظف', { integer: true, min: 1 })],
};

// Public route (no auth) — for QR code page
router.get('/public/:id', devicesController.getPublicInfo);

// Apply authentication and base permission to all routes
router.use(requireAuth);
router.use(requirePermission('devices_view'));

// Device types
router.get('/types', devicesController.getDeviceTypes);
router.post('/types', requirePermission('devices_manage'), devicesController.createDeviceType);
router.put('/types/:id', requirePermission('devices_manage'), devicesController.updateDeviceType);
router.delete('/types/:id', requirePermission('devices_manage'), devicesController.deleteDeviceType);

// Device stats
router.get('/stats', devicesController.getStats);

// Import routes
router.get('/import/template', devicesImportController.getTemplate);
router.post('/import/preview', devicesImportController.uploadMiddleware, devicesImportController.previewImport);
router.post('/import/execute', devicesImportController.uploadMiddleware, devicesImportController.executeImport);

// Export routes
router.get('/export/excel', devicesController.exportToExcel);
router.get('/export/pdf', devicesPdfController.generateDevicesReportPDF);

// Device assignment
router.post('/assign', requirePermission('assignments_manage'), validate(assignRules), devicesController.assignDevice);
router.post('/return', requirePermission('assignments_manage'), validate({ device_id: [V.required('device_id', 'الجهاز'), V.number('device_id', 'الجهاز', { integer: true })] }), devicesController.returnDevice);

// CRUD
router.get('/', validateQueryInt('device_type_id'), devicesController.getAll);
router.get('/:id', validateId, devicesController.getById);
router.post('/', requirePermission('devices_manage'), validate(deviceRules), devicesController.create);
router.put('/:id', requirePermission('devices_manage'), validateId, validate({ ...deviceRules, device_type_id: [V.number('device_type_id', 'نوع الجهاز', { integer: true, min: 1 })] }), devicesController.update);
router.delete('/:id', requirePermission('devices_manage'), validateId, devicesController.delete);

module.exports = router;
