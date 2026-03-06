const jwt = require('jsonwebtoken');
const pool = require('../config/database');

const authenticateToken = (req, res, next) => {
  // Read token from httpOnly cookie first, then Authorization header as fallback
  const authHeader = req.headers['authorization'];
  const token = (req.cookies && req.cookies.token) || (authHeader && authHeader.split(' ')[1]);

  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      req.user = null;
      return next();
    }
    req.user = user;
    next();
  });
};

const requireAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = (req.cookies && req.cookies.token) || (authHeader && authHeader.split(' ')[1]);

  if (!token) {
    return res.status(401).json({ error: 'يجب تسجيل الدخول', code: 'NO_TOKEN' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'انتهت صلاحية الجلسة - يرجى تسجيل الدخول مرة أخرى', code: 'TOKEN_EXPIRED' });
      }
      return res.status(403).json({ error: 'غير مصرح - يرجى تسجيل الدخول مرة أخرى', code: 'INVALID_TOKEN' });
    }
    
    req.user = user;
    next();
  });
};

/**
 * requirePermission(key)
 * Middleware factory — checks that req.user has the given permission key.
 * super_admin always passes. Users with empty permissions object pass (backward compat).
 */
const requirePermission = (key) => async (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required', code: 'NO_TOKEN' });
  if (req.user.role === 'super_admin') return next();

  // Load permissions from DB (cached per-request for efficiency)
  if (!req.user._permissionsLoaded) {
    try {
      const result = await pool.query('SELECT permissions FROM users WHERE id = $1', [req.user.id]);
      req.user.permissions = result.rows[0]?.permissions || {};
      req.user._permissionsLoaded = true;
    } catch (err) {
      return res.status(500).json({ error: 'Failed to load permissions' });
    }
  }

  const perms = req.user.permissions;
  // Backward compat: if no permissions defined yet, grant access
  if (!perms || Object.keys(perms).length === 0) return next();
  if (perms[key] === true) return next();
  return res.status(403).json({ error: 'Access denied — insufficient permissions', code: 'NO_PERMISSION', required: key });
};

module.exports = { authenticateToken, requireAuth, requirePermission };
