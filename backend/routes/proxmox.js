const express = require('express');
const router = express.Router();
const { requireAuth, requirePermission } = require('../middleware/auth');
const ctrl = require('../controllers/proxmoxController');

// Inline super admin check (for destructive admin-only actions)
const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Super admin access required' });
  }
  next();
};

// All routes require auth and proxmox_view permission
router.use(requireAuth);
router.use(requirePermission('proxmox_view'));

// Config (Super Admin only)
router.get('/config', requireSuperAdmin, ctrl.getConfig);
router.post('/config', requireSuperAdmin, ctrl.saveConfig);
router.put('/config/:id', requireSuperAdmin, ctrl.updateConfig);
router.delete('/config/:id', requireSuperAdmin, ctrl.deleteConfig);
router.post('/test-connection', requireSuperAdmin, ctrl.testConnection);

// Monitoring (any user with proxmox_view)
router.get('/dashboard', ctrl.getDashboard);
router.get('/nodes', ctrl.getNodes);
router.get('/all-guests', ctrl.getAllGuests);
router.get('/vms', ctrl.getVMs);
router.get('/containers', ctrl.getContainers);
router.get('/storage', ctrl.getStorage);
router.get('/backups', ctrl.getBackups);
router.get('/tasks', ctrl.getTasks);
router.get('/resources', ctrl.getResources);
router.get('/alerts', ctrl.getAlerts);router.get('/disks', ctrl.getDisks);
router.get('/disks/smart', ctrl.getDiskSmart);
// Actions (Super Admin only)
router.post('/vms/:vmid/:action', requireSuperAdmin, ctrl.vmAction);
router.post('/containers/:vmid/:action', requireSuperAdmin, ctrl.containerAction);
router.put('/alerts/:id/read', ctrl.markAlertRead);
router.put('/alerts/:id/resolve', ctrl.resolveAlert);
router.post('/alerts/resolve-all', requireSuperAdmin, ctrl.resolveAllAlerts);
router.delete('/alerts/old', requireSuperAdmin, ctrl.deleteOldAlerts);
router.get('/alerts/stats', ctrl.getAlertStats);

// Thresholds (Super Admin only)
router.get('/thresholds', ctrl.getThresholds);
router.post('/thresholds', requireSuperAdmin, ctrl.saveThresholds);

module.exports = router;
