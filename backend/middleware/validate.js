/**
 * Input Validation Middleware
 * Validates request body fields before reaching controllers.
 * No external dependencies — pure custom validators.
 */

/* ═══════════════ VALIDATOR FUNCTIONS ═══════════════ */
const validators = {
  required: (field, label) => (val) => {
    if (val === undefined || val === null || (typeof val === 'string' && val.trim() === '')) {
      return `${label || field} مطلوب`;
    }
    return null;
  },

  string: (field, label, { min, max } = {}) => (val) => {
    if (val === undefined || val === null || val === '') return null; // skip if empty (use required for mandatory)
    if (typeof val !== 'string') return `${label || field} يجب أن يكون نصاً`;
    if (min && val.trim().length < min) return `${label || field} يجب أن يكون ${min} أحرف على الأقل`;
    if (max && val.trim().length > max) return `${label || field} يجب ألا يتجاوز ${max} حرف`;
    return null;
  },

  email: (field, label) => (val) => {
    if (!val || val === '') return null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return `${label || field} صيغة البريد الإلكتروني غير صحيحة`;
    return null;
  },

  phone: (field, label) => (val) => {
    if (!val || val === '') return null;
    // Allow digits, +, -, spaces, parentheses
    if (!/^[\d\s\+\-\(\)]{7,20}$/.test(val)) return `${label || field} رقم الهاتف غير صحيح`;
    return null;
  },

  number: (field, label, { min, max, integer } = {}) => (val) => {
    if (val === undefined || val === null || val === '') return null;
    const num = Number(val);
    if (isNaN(num)) return `${label || field} يجب أن يكون رقماً`;
    if (integer && !Number.isInteger(num)) return `${label || field} يجب أن يكون عدداً صحيحاً`;
    if (min !== undefined && num < min) return `${label || field} يجب أن يكون ${min} على الأقل`;
    if (max !== undefined && num > max) return `${label || field} يجب ألا يتجاوز ${max}`;
    return null;
  },

  enum: (field, label, allowed) => (val) => {
    if (!val || val === '') return null;
    if (!allowed.includes(val)) return `${label || field} قيمة غير مقبولة. القيم المتاحة: ${allowed.join(', ')}`;
    return null;
  },

  date: (field, label) => (val) => {
    if (!val || val === '') return null;
    if (isNaN(Date.parse(val))) return `${label || field} تاريخ غير صحيح`;
    return null;
  },

  ip: (field, label) => (val) => {
    if (!val || val === '') return null;
    // IPv4 or IPv6 basic validation
    const ipv4 = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/;
    const ipv6 = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}(\/\d{1,3})?$/;
    if (!ipv4.test(val) && !ipv6.test(val)) return `${label || field} عنوان IP غير صحيح`;
    return null;
  },

  url: (field, label) => (val) => {
    if (!val || val === '') return null;
    try { new URL(val); return null; } catch { return `${label || field} رابط غير صحيح`; }
  },

  password: (field, label, { min = 6 } = {}) => (val) => {
    if (!val || val === '') return null;
    if (val.length < min) return `${label || field} يجب أن يكون ${min} أحرف على الأقل`;
    return null;
  },
};

/* ═══════════════ MIDDLEWARE FACTORY ═══════════════ */

/**
 * Creates validation middleware.
 * @param {Object} rules - { fieldName: [validatorFn, validatorFn, ...] }
 * @returns Express middleware
 *
 * Usage:
 *   const { validate, V } = require('../middleware/validate');
 *   router.post('/', validate({
 *     full_name: [V.required('full_name', 'اسم الموظف'), V.string('full_name', 'الاسم', { min: 2, max: 100 })],
 *     email:     [V.email('email', 'البريد')],
 *   }), controller.create);
 */
function validate(rules) {
  return (req, res, next) => {
    const errors = [];

    for (const [field, fieldValidators] of Object.entries(rules)) {
      const value = req.body[field];
      for (const validatorFn of fieldValidators) {
        const error = validatorFn(value);
        if (error) {
          errors.push({ field, message: error });
          break; // stop at first error per field
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'بيانات غير صالحة',
        details: errors,
        message: errors.map(e => e.message).join(' | ')
      });
    }

    // Trim string fields
    for (const [field] of Object.entries(rules)) {
      if (typeof req.body[field] === 'string') {
        req.body[field] = req.body[field].trim();
      }
    }

    next();
  };
}

/* ═══════════════ PARAM VALIDATORS ═══════════════ */

/** Validate that :id param is a positive integer */
function validateId(req, res, next) {
  const id = parseInt(req.params.id);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      error: 'معرّف غير صالح',
      message: 'الـ ID يجب أن يكون رقماً صحيحاً موجباً'
    });
  }
  req.params.id = id; // normalize
  next();
}

/** Validate query params are safe integers (for filtering) */
function validateQueryInt(...paramNames) {
  return (req, res, next) => {
    for (const param of paramNames) {
      if (req.query[param] !== undefined && req.query[param] !== '') {
        const val = parseInt(req.query[param]);
        if (isNaN(val)) {
          return res.status(400).json({
            success: false,
            error: `المعامل ${param} يجب أن يكون رقماً`
          });
        }
        req.query[param] = val;
      }
    }
    next();
  };
}

module.exports = {
  validate,
  validateId,
  validateQueryInt,
  V: validators
};
