/**
 * Unified Error Handler Middleware
 * Catches all errors and returns safe, consistent responses.
 * - Hides stack traces from clients
 * - Logs full errors to file via Winston
 * - Handles known error types (validation, DB, auth)
 */

const logger = require('../utils/logger');
const Sentry = require('@sentry/node');

class AppError extends Error {
  constructor(message, statusCode = 500, code = 'SERVER_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

/**
 * Global error handler — must be registered AFTER all routes in Express.
 * app.use(errorHandler);
 */
function errorHandler(err, req, res, _next) {
  // Default values
  let statusCode = err.statusCode || 500;
  let message = err.message || 'حدث خطأ غير متوقع';
  let code = err.code || 'SERVER_ERROR';

  // ── PostgreSQL errors ──
  if (err.code === '23505') {
    // Unique violation
    statusCode = 409;
    code = 'DUPLICATE';
    const detail = err.detail || '';
    const match = detail.match(/\(([^)]+)\)=\(([^)]+)\)/);
    if (match) {
      message = `القيمة "${match[2]}" موجودة بالفعل في الحقل "${match[1]}"`;
    } else {
      message = 'هذا السجل موجود بالفعل';
    }
  } else if (err.code === '23503') {
    // Foreign key violation
    statusCode = 400;
    code = 'FOREIGN_KEY';
    message = 'لا يمكن تنفيذ العملية — يوجد سجل مرتبط';
  } else if (err.code === '23502') {
    // Not null violation
    statusCode = 400;
    code = 'REQUIRED_FIELD';
    message = `الحقل "${err.column}" مطلوب`;
  } else if (err.code === '22P02') {
    // Invalid text representation (e.g., passing string where int expected)
    statusCode = 400;
    code = 'INVALID_INPUT';
    message = 'قيمة غير صالحة — تأكد من صحة البيانات';
  }

  // ── JSON parse errors ──
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'صيغة JSON غير صالحة';
  }

  // ── Payload too large ──
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'حجم البيانات كبير جداً';
  }

  // ── CORS errors ──
  if (err.message === 'Not allowed by CORS') {
    statusCode = 403;
    code = 'CORS_BLOCKED';
    message = 'الوصول غير مسموح من هذا المصدر';
  }

  // ── Multer file upload errors ──
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    code = 'FILE_TOO_LARGE';
    message = 'حجم الملف كبير جداً';
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    code = 'UNEXPECTED_FILE';
    message = 'نوع الملف غير مقبول';
  }

  // ── Log full error (server-side only) ──
  if (statusCode >= 500) {
    // Report to Sentry if configured
    Sentry.withScope(scope => {
      scope.setTag('status_code', statusCode);
      scope.setTag('error_code', code);
      scope.setExtra('url', req.originalUrl);
      scope.setExtra('method', req.method);
      Sentry.captureException(err);
    });

    const safeBody = req.body ? { ...req.body } : {};
    ['password', 'token', 'secret', 'key'].forEach(k => {
      if (safeBody[k]) safeBody[k] = '***';
    });
    logger.error(`${req.method} ${req.originalUrl} — ${err.message}`, {
      statusCode,
      stack: err.stack,
      body: Object.keys(safeBody).length > 0 ? safeBody : undefined,
    });
  }

  // ── Send response ──
  res.status(statusCode).json({
    success: false,
    error: statusCode >= 500 ? 'حدث خطأ في الخادم' : message,
    code,
    // Only include details in development
    ...(process.env.NODE_ENV === 'development' && statusCode >= 500 && {
      _debug: {
        message: err.message,
        stack: err.stack?.split('\n').slice(0, 3)
      }
    })
  });
}

/**
 * 404 handler — register AFTER all routes but BEFORE errorHandler.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: 'المسار غير موجود',
    code: 'NOT_FOUND',
    path: req.originalUrl
  });
}

module.exports = { AppError, errorHandler, notFoundHandler };
