const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const {
  generateKey,
  listKeys,
  revokeKey,
  deleteKey,
  getProductionAgent
} = require('../controllers/agentController');

// Key management — requires logged-in user (admin)
router.get('/keys', requireAuth, listKeys);
router.post('/keys', requireAuth, generateKey);
router.patch('/keys/:id/revoke', requireAuth, revokeKey);
router.delete('/keys/:id', requireAuth, deleteKey);

// Download agent scripts (must have valid API key passed as query param OR be logged in)
router.get('/script', getProductionAgent);          // agent.ps1 (used by setup)
router.get('/setup', requireAuth, (req, res) => {
  req.query.type = 'setup';
  return getProductionAgent(req, res);              // IT-Agent-Setup.ps1
});

module.exports = router;
