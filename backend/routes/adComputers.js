const express = require('express');
const router = express.Router();
const adComputersController = require('../controllers/adComputersController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { validateAgentKey } = require('../controllers/agentController');

// Middleware: accept either a valid JWT (web UI) or a valid Agent API Key (agent script)
const agentOrUserAuth = async (req, res, next) => {
  // Accept key from x-agent-key header OR Authorization: Bearer header
  const agentKey = req.headers['x-agent-key'] ||
    (req.headers['authorization']?.startsWith('Bearer ITSYS-') ? req.headers['authorization'].replace('Bearer ', '') : null);
  if (agentKey) {
    const valid = await validateAgentKey(agentKey);
    if (valid) { req.isAgent = true; return next(); }
    return res.status(401).json({ error: 'Invalid agent key' });
  }
  // Fall back to JWT
  return requireAuth(req, res, next);
};

// Agent routes — must come BEFORE router.use(requireAuth)
router.post('/import-specs', agentOrUserAuth, adComputersController.importSpecs);
router.post('/report-error', agentOrUserAuth, adComputersController.reportError);

router.use(requireAuth);
router.use(requirePermission('ad_view'));

router.get('/', adComputersController.getCachedComputers);
router.get('/fetch', requirePermission('ad_manage'), adComputersController.fetchComputers);
router.get('/collector-script', adComputersController.getCollectorScript);
router.get('/gpo-script', adComputersController.getGPOScript);

// Alert settings
router.get('/alert-settings',    requireAuth, adComputersController.getAlertSettings);
router.put('/alert-settings',    requireAuth, adComputersController.updateAlertSettings);

// Error management (duplicate removed — defined above before requireAuth)
router.get('/errors',                 requireAuth,     adComputersController.getErrors);
router.patch('/errors/:id/resolve',   requireAuth,     adComputersController.resolveError);
router.delete('/errors/:id',          requireAuth,     adComputersController.deleteError);

router.get('/:name', requireAuth, adComputersController.getComputerDetails);
router.post('/assign', requirePermission('ad_manage'), adComputersController.assignEmployee);

module.exports = router;
