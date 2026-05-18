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
  status: [V.enum('status', 'الحالة', ['available', 'assigned', 'maintenance', 'retired', 'disposed'])],
  purchase_date: [V.date('purchase_date', 'تاريخ الشراء')],
  warranty_end: [V.date('warranty_end', 'نهاية الضمان')],
  cpu: [V.string('cpu', 'المعالج', { max: 255 })],
  ram: [V.string('ram', 'الرام', { max: 100 })],
  storage: [V.string('storage', 'التخزين', { max: 255 })],
  os: [V.string('os', 'نظام التشغيل', { max: 255 })],
  ip_address: [V.string('ip_address', 'IP', { max: 50 })],
  mac_address: [V.string('mac_address', 'MAC', { max: 50 })],
  location: [V.string('location', 'الموقع', { max: 255 })],
  supplier: [V.string('supplier', 'المورد', { max: 255 })],
  condition: [V.string('condition', 'الحالة الفعلية', { max: 50 })],
  notes: [V.string('notes', 'ملاحظات', { max: 2000 })],
};

const assignRules = {
  device_id: [V.required('device_id', 'الجهاز'), V.number('device_id', 'الجهاز', { integer: true, min: 1 })],
  employee_id: [V.required('employee_id', 'الموظف'), V.number('employee_id', 'الموظف', { integer: true, min: 1 })],
};

/**
 * @swagger
 * /devices/public/{id}:
 *   get:
 *     tags: [Devices]
 *     summary: Get public device info (for QR codes)
 *     security: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Public device info
 */
// Public route (no auth) — for QR code page
router.get('/public/:id', devicesController.getPublicInfo);

// Apply authentication and base permission to all routes
router.use(requireAuth);
router.use(requirePermission('devices_view'));

/**
 * @swagger
 * /devices/types:
 *   get:
 *     tags: [Devices]
 *     summary: Get all device types
 *     responses:
 *       200:
 *         description: List of device types
 *   post:
 *     tags: [Devices]
 *     summary: Create device type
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
 *     responses:
 *       201:
 *         description: Device type created
 */
// Device types
router.get('/types', devicesController.getDeviceTypes);
router.post('/types', requirePermission('devices_manage'), devicesController.createDeviceType);
router.put('/types/:id', requirePermission('devices_manage'), devicesController.updateDeviceType);
router.delete('/types/:id', requirePermission('devices_manage'), devicesController.deleteDeviceType);

/**
 * @swagger
 * /devices/stats:
 *   get:
 *     tags: [Devices]
 *     summary: Get device statistics
 *     responses:
 *       200:
 *         description: Device stats (total, by status, by type)
 */
// Device stats
router.get('/stats', devicesController.getStats);

// Import routes
router.get('/import/template', devicesImportController.getTemplate);
router.post('/import/preview', devicesImportController.uploadMiddleware, devicesImportController.previewImport);
router.post('/import/execute', devicesImportController.uploadMiddleware, devicesImportController.executeImport);

// Export routes
router.get('/export/excel', devicesController.exportToExcel);
router.get('/export/pdf', devicesPdfController.generateDevicesReportPDF);

/**
 * @swagger
 * /devices/assign:
 *   post:
 *     tags: [Devices]
 *     summary: Assign a device to an employee
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [device_id, employee_id]
 *             properties:
 *               device_id:
 *                 type: integer
 *               employee_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Device assigned
 *
 * /devices/return:
 *   post:
 *     tags: [Devices]
 *     summary: Return a device from an employee
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [device_id]
 *             properties:
 *               device_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Device returned
 */
// Device assignment
router.post('/assign', requirePermission('assignments_manage'), validate(assignRules), devicesController.assignDevice);
router.post('/return', requirePermission('assignments_manage'), validate({ assignment_id: [V.required('assignment_id', 'التسليم'), V.number('assignment_id', 'التسليم', { integer: true })] }), devicesController.returnDevice);

/**
 * @swagger
 * /devices:
 *   get:
 *     tags: [Devices]
 *     summary: Get all devices
 *     parameters:
 *       - in: query
 *         name: device_type_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of devices
 *   post:
 *     tags: [Devices]
 *     summary: Create a new device
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [device_type_id]
 *             properties:
 *               device_type_id:
 *                 type: integer
 *               brand:
 *                 type: string
 *               model:
 *                 type: string
 *               serial_number:
 *                 type: string
 *               asset_tag:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [active, inactive, maintenance, retired]
 *               purchase_date:
 *                 type: string
 *                 format: date
 *               warranty_end:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Device created
 *
 * /devices/{id}:
 *   get:
 *     tags: [Devices]
 *     summary: Get device by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Device details
 *   put:
 *     tags: [Devices]
 *     summary: Update device
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Device updated
 *   delete:
 *     tags: [Devices]
 *     summary: Delete device
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Device deleted
 */
// CRUD
router.get('/', validateQueryInt('device_type_id'), devicesController.getAll);
router.get('/:id', validateId, devicesController.getById);
router.post('/', requirePermission('devices_manage'), validate(deviceRules), devicesController.create);
router.put('/:id', requirePermission('devices_manage'), validateId, validate({ ...deviceRules, device_type_id: [V.number('device_type_id', 'نوع الجهاز', { integer: true, min: 1 })] }), devicesController.update);
router.post('/:id/sync-specs-from-ad', requirePermission('devices_manage'), validateId, devicesController.syncSpecsFromAD);
router.delete('/:id', requirePermission('devices_manage'), validateId, devicesController.delete);

module.exports = router;
