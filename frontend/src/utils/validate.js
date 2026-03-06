/**
 * Lightweight form validation utility.
 * 
 * Usage:
 *   const errors = validate(formData, {
 *     full_name: { required: true },
 *     email: { required: true, email: true },
 *     phone: { pattern: /^[0-9+\-\s]+$/, message: 'رقم هاتف غير صالح' },
 *   });
 *   if (Object.keys(errors).length > 0) { setErrors(errors); return; }
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validate(data, rules) {
  const errors = {};

  for (const [field, fieldRules] of Object.entries(rules)) {
    const value = data[field];
    const isEmpty = value === undefined || value === null || String(value).trim() === '';

    if (fieldRules.required && isEmpty) {
      errors[field] = fieldRules.requiredMessage || 'هذا الحقل مطلوب';
      continue;
    }

    if (!isEmpty) {
      if (fieldRules.email && !EMAIL_REGEX.test(value)) {
        errors[field] = fieldRules.emailMessage || 'بريد إلكتروني غير صالح';
      }

      if (fieldRules.minLength && String(value).length < fieldRules.minLength) {
        errors[field] = fieldRules.message || `يجب أن يكون ${fieldRules.minLength} أحرف على الأقل`;
      }

      if (fieldRules.pattern && !fieldRules.pattern.test(value)) {
        errors[field] = fieldRules.message || 'قيمة غير صالحة';
      }

      if (fieldRules.match && value !== data[fieldRules.match]) {
        errors[field] = fieldRules.matchMessage || 'القيم غير متطابقة';
      }
    }
  }

  return errors;
}
