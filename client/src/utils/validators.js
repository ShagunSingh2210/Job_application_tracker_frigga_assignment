import { STATUSES } from './statuses.js';
import { todayInputValue } from './formatDate.js';

export const TEXT_MAX_LENGTH = 100;
export const NOTES_MAX_LENGTH = 1000;

/** Form fields in on-screen order, used to focus the first invalid one. */
export const FIELD_ORDER = ['company', 'role', 'status', 'appliedDate', 'jobUrl', 'notes'];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Checks a required, length-limited text field.
 *
 * @param {string} value
 * @param {string} label - Field name used in the message, such as "Company".
 * @returns {string} An error message, or an empty string when valid.
 */
function validateRequiredText(value, label) {
  const trimmed = value.trim();
  if (!trimmed) {
    return `${label} is required`;
  }
  if (trimmed.length > TEXT_MAX_LENGTH) {
    return `${label} must be ${TEXT_MAX_LENGTH} characters or fewer`;
  }
  return '';
}

/**
 * Checks that a string is an absolute http or https URL.
 *
 * @param {string} value
 * @returns {boolean}
 */
function isHttpUrl(value) {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/** One rule per field. Each returns an error message, or an empty string when valid. */
const RULES = {
  company: (value) => validateRequiredText(value, 'Company'),
  role: (value) => validateRequiredText(value, 'Role'),
  status: (value) => (STATUSES.includes(value) ? '' : 'Choose a status'),
  appliedDate: (value) => {
    if (!value) {
      return '';
    }
    if (!DATE_PATTERN.test(value)) {
      return 'Enter a valid date';
    }
    // "YYYY-MM-DD" strings compare correctly as plain text.
    return value > todayInputValue() ? 'Applied date cannot be in the future' : '';
  },
  jobUrl: (value) => {
    const trimmed = value.trim();
    if (!trimmed || isHttpUrl(trimmed)) {
      return '';
    }
    return 'Enter a link that starts with http:// or https://';
  },
  notes: (value) =>
    value.trim().length > NOTES_MAX_LENGTH ? `Notes must be ${NOTES_MAX_LENGTH} characters or fewer` : '',
};

/**
 * Validates a single form field.
 *
 * @param {string} name - One of FIELD_ORDER.
 * @param {string} value - The field's current value.
 * @returns {string} An error message, or an empty string when valid.
 */
export function validateField(name, value) {
  return RULES[name](value);
}

/**
 * Validates every field of the application form.
 *
 * @param {Record<string, string>} values - Current form values.
 * @returns {Record<string, string>} Error messages keyed by field name; empty when all valid.
 */
export function validateApplication(values) {
  const errors = {};
  for (const name of FIELD_ORDER) {
    const message = validateField(name, values[name]);
    if (message) {
      errors[name] = message;
    }
  }
  return errors;
}
