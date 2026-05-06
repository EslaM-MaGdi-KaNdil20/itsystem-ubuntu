const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/printManagementController');
const reportExport = require('../controllers/printReportExport');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validateId } = require('../middleware/validate');

router.use(requireAuth);
router.use(requirePermission('print_management_view'));

// Stats
router.get('/stats', ctrl.getStats);

// Printers CRUD (Collection routes)
router.get('/', ctrl.getAll);
router.post('/', requirePermission('print_management_manage'), ctrl.create);

// Supplies
router.get('/supplies/all', ctrl.getSupplies);
router.post('/supplies', requirePermission('print_management_manage'), ctrl.createSupply);
router.put('/supplies/:id', requirePermission('print_management_manage'), validateId, ctrl.updateSupply);
router.delete('/supplies/:id', requirePermission('print_management_manage'), validateId, ctrl.deleteSupply);

// Quotas
router.get('/quotas/all', ctrl.getQuotas);
router.post('/quotas', requirePermission('print_management_manage'), ctrl.createQuota);
router.put('/quotas/:id', requirePermission('print_management_manage'), validateId, ctrl.updateQuota);
router.delete('/quotas/:id', requirePermission('print_management_manage'), validateId, ctrl.deleteQuota);

// Maintenance
router.post('/maintenance', requirePermission('print_management_manage'), ctrl.addMaintenance);

// Network Monitoring (Phase 18)
router.get('/monitoring/live-status',      ctrl.getLiveStatus);
router.get('/monitoring/live-status/:id',  validateId, ctrl.getLiveStatusById);
router.get('/monitoring/jobs',             ctrl.getPrintJobs);
router.get('/monitoring/jobs/stats',       ctrl.getPrintJobStats);
router.post('/monitoring/snmp-config/:id', requirePermission('print_management_manage'), validateId, ctrl.saveSnmpConfig);
router.post('/monitoring/snmp-config',     requirePermission('print_management_manage'), ctrl.saveSnmpConfigByBody);
router.post('/monitoring/test-snmp/:id',   requirePermission('print_management_manage'), validateId, ctrl.testSnmpConnection);
router.post('/monitoring/snmp-test',       requirePermission('print_management_manage'), ctrl.testSnmpConnectionByBody);
router.post('/monitoring/force-poll',      requirePermission('print_management_manage'), ctrl.forcePoll);

// Cost Management (Phase 19.1)
router.get('/cost/settings',              ctrl.getCostSettings);
router.post('/cost/settings/:id',         requirePermission('print_management_manage'), validateId, ctrl.saveCostSettings);
router.get('/cost/by-dept',               ctrl.getCostByDept);
router.get('/cost/by-user',               ctrl.getCostByUser);
router.get('/cost/budgets',               ctrl.getDeptBudgets);
router.post('/cost/budgets',              requirePermission('print_management_manage'), ctrl.saveDeptBudget);

// Executive Dashboard (Phase 19.5)
router.get('/executive-summary',          ctrl.getExecutiveSummary);

// Reports Export (Phase 19.2)
router.get('/reports/excel',              reportExport.exportExcel);
router.get('/reports/pdf',                reportExport.exportPDF);

// Smart Maintenance Scheduling (Phase 19.3)
router.get('/maintenance-schedules',                ctrl.getMaintenanceSchedules);
router.get('/maintenance-schedules/due',            ctrl.getDueMaintenances);
router.post('/maintenance-schedules',               requirePermission('print_management_manage'), ctrl.saveMaintenanceSchedule);
router.post('/maintenance-schedules/:id/complete',  requirePermission('print_management_manage'), validateId, ctrl.completeMaintenanceSchedule);
router.delete('/maintenance-schedules/:id',         requirePermission('print_management_manage'), validateId, ctrl.deleteMaintenanceSchedule);

// Print Policies (Phase 19.6)
router.get('/policies',                   ctrl.getPrintPolicies);
router.get('/policies/violations',        ctrl.getPolicyViolations);
router.post('/policies',                  requirePermission('print_management_manage'), ctrl.savePrintPolicy);
router.delete('/policies/:id',            requirePermission('print_management_manage'), validateId, ctrl.deletePrintPolicy);

// Printer Incidents (Phase 19.4)
router.get('/tickets',                    ctrl.getPrinterTickets);

// ============================================
// PUT CATCH-ALL ROUTER PARAMS AT THE BOTTOM
// ============================================
router.get('/:id', validateId, ctrl.getById);
router.put('/:id', requirePermission('print_management_manage'), validateId, ctrl.update);
router.delete('/:id', requirePermission('print_management_manage'), validateId, ctrl.remove);

module.exports = router;
