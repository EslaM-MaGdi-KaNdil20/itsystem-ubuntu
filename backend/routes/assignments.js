const express = require('express');
const router = express.Router();
const assignmentsExport = require('../controllers/assignmentsExport');
const assignmentsPdfController = require('../controllers/assignmentsPdfController');
const { requireAuth, requirePermission } = require('../middleware/auth');

// Apply auth and base permission to all export routes
router.use(requireAuth);
router.use(requirePermission('assignments_view'));

// Export routes
router.get('/export/excel', assignmentsExport.exportToExcel);
router.get('/export/pdf', assignmentsPdfController.generateAssignmentsReportPDF);
router.get('/:id/pdf', assignmentsPdfController.generateSingleAssignmentPDF);

module.exports = router;
