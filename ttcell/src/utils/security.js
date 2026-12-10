/**
 * XSS Security Utilities
 * 
 * Centralized security helpers for sanitizing, validating, and
 * safely rendering user-controlled data throughout the application.
 * 
 * Principle: Treat ALL user input as untrusted. Prefer output encoding
 * over input filtering. Sanitize only when HTML is intentionally allowed.
 */

/**
 * Sanitize a plain-text string for safe rendering in text contexts.
 * Strips HTML tags and normalizes whitespace. Does NOT encode entities
 * because React's JSX auto-escapes text content.
 * 
 * Use this for API response fields that should NEVER contain HTML
 * (e.g., error messages, names, descriptions).
 * 
 * @param {string} input - The raw string to sanitize.
 * @param {number} [maxLength=10000] - Maximum length to truncate to.
 * @returns {string} Sanitized plain text.
 */
export function sanitizeText(input, maxLength = 10000) {
  if (typeof input !== 'string') return '';
  // Strip any HTML tags
  const stripped = input.replace(/<[^>]*>/g, '');
  // Collapse multiple whitespace
  const collapsed = stripped.replace(/\s+/g, ' ').trim();
  // Truncate to prevent abuse
  return collapsed.slice(0, maxLength);
}

/**
 * Validate that a URL is safe for use in href/src attributes.
 * Blocks javascript:, data:, vbscript:, and other dangerous protocols.
 * 
 * @param {string} url - The URL to validate.
 * @returns {boolean} True if the URL is safe.
 */
export function isSafeUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim().toLowerCase();
  // Block dangerous protocols
  const dangerousProtocols = [
    'javascript:', 'vbscript:', 'data:text/html', 'data:application',
  ];
  for (const proto of dangerousProtocols) {
    if (trimmed.startsWith(proto)) return false;
  }
  // Allow relative URLs, http, https, mailto, tel
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('#')
  ) {
    return true;
  }
  // Block anything else with a colon (potential protocol injection)
  if (trimmed.includes(':')) return false;
  // Allow relative paths without protocols
  return true;
}

/**
 * Sanitize a URL, returning '#' if the URL is unsafe.
 * 
 * @param {string} url - The URL to sanitize.
 * @returns {string} The original URL if safe, or '#' if dangerous.
 */
export function sanitizeUrl(url) {
  return isSafeUrl(url) ? url : '#';
}

/**
 * Validate that a value looks like a valid ID (numeric or UUID).
 * Used to validate URL parameters like projectId before API calls.
 * 
 * @param {string} id - The ID to validate.
 * @returns {boolean} True if the ID matches expected patterns.
 */
export function isValidId(id) {
  if (id === null || id === undefined) return false;
  const strId = String(id).trim();
  // Numeric ID
  if (/^\d+$/.test(strId)) return true;
  // UUID v4
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(strId)) return true;
  // MongoDB ObjectId (24 hex characters)
  if (/^[0-9a-fA-F]{24}$/.test(strId)) return true;
  // Short alphanumeric slug or project code (e.g. "Project 9", allow spaces)
  if (/^[a-zA-Z0-9_\-\s]{1,64}$/.test(strId)) return true;
  return false;
}

/**
 * Sanitize an API error message. Extracts only the text content,
 * strips any HTML, and truncates to prevent log injection.
 * 
 * @param {*} error - The axios error object or string.
 * @param {string} fallback - Fallback message if extraction fails.
 * @returns {string} Safe error message string.
 */
export function sanitizeErrorMessage(error, fallback = 'An unexpected error occurred.') {
  if (typeof error === 'string') {
    return sanitizeText(error, 500);
  }
  const serverMessage = error?.response?.data?.message
    || error?.response?.data?.detail
    || error?.message;
  if (typeof serverMessage === 'string') {
    return sanitizeText(serverMessage, 500);
  }
  return fallback;
}

/**
 * Safely parse JSON from localStorage with fallback.
 * Protects against corrupted or malicious localStorage data.
 * 
 * @param {string} key - The localStorage key.
 * @param {*} fallback - Fallback value if parsing fails.
 * @returns {*} Parsed value or fallback.
 */
export function safeLocalStorageGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    // Basic type check to prevent prototype pollution
    if (parsed !== null && typeof parsed === 'object' && parsed.constructor !== Object && !Array.isArray(parsed)) {
      return fallback;
    }
    return parsed;
  } catch {
    // Remove corrupted data
    try { localStorage.removeItem(key); } catch { /* ignore */ }
    return fallback;
  }
}

/**
 * Validate email address format and length.
 * 
 * @param {string} email - Email string.
 * @returns {boolean} True if format and length are valid.
 */
export function validateEmail(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length > 254) return false;
  // RFC 5322 simplified email validation regex
  const regex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return regex.test(trimmed);
}

/**
 * Validate password strength and length.
 * Enforces at least 8 characters, max 128 characters, with:
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one digit
 * - At least one special character
 * 
 * @param {string} password - Password string.
 * @returns {boolean} True if password meets all complexity rules.
 */
export function validatePassword(password) {
  if (typeof password !== 'string') return false;
  if (password.length < 8 || password.length > 128) return false;
  
  // Complexity check
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>_+\-=\[\]\\\/`~';]/.test(password);
  
  return hasUpper && hasLower && hasDigit && hasSpecial;
}

/**
 * Validate phone number format (exactly 10 digits).
 * 
 * @param {string} phone - Phone number.
 * @returns {boolean} True if phone number is exactly 10 digits.
 */
export function validatePhone(phone) {
  if (typeof phone !== 'string' && typeof phone !== 'number') return false;
  const str = String(phone).trim();
  return /^\d{10}$/.test(str);
}

/**
 * Validate that a string's length is within bounds.
 * 
 * @param {string} val - String value.
 * @param {number} min - Minimum length.
 * @param {number} max - Maximum length.
 * @param {boolean} [allowEmpty=false] - Whether empty value is allowed.
 * @returns {boolean} True if string length is valid.
 */
export function validateLength(val, min, max, allowEmpty = false) {
  if (val === null || val === undefined) return allowEmpty;
  const str = String(val);
  if (str === '') return allowEmpty;
  return str.length >= min && str.length <= max;
}

/**
 * Validate device serial number format.
 * Must be alphanumeric with hyphens, underscores, slashes, or colons, 3 to 50 chars.
 * 
 * @param {string} serial - Serial number.
 * @returns {boolean} True if serial number is valid.
 */
export function validateSerialNumber(serial) {
  if (typeof serial !== 'string') return false;
  const trimmed = serial.trim();
  if (trimmed.length < 3 || trimmed.length > 50) return false;
  return /^[a-zA-Z0-9_\-\/\\:]{3,50}$/.test(trimmed);
}

/**
 * Validate file upload parameters.
 * Checks file extension, MIME type, and file size.
 * 
 * @param {File} file - File object.
 * @param {object} options - Validation options.
 * @param {string[]} options.allowedExtensions - e.g. ['.csv']
 * @param {string[]} options.allowedMimeTypes - e.g. ['text/csv']
 * @param {number} options.maxSizeBytes - Max size in bytes.
 * @returns {{valid: boolean, error?: string}} Validation result.
 */
export function validateFileUpload(file, options = {}) {
  if (!file) return { valid: false, error: 'No file provided.' };
  
  // Size validation
  if (options.maxSizeBytes && file.size > options.maxSizeBytes) {
    const mb = (options.maxSizeBytes / (1024 * 1024)).toFixed(1);
    return { valid: false, error: `File size exceeds maximum limit of ${mb}MB.` };
  }
  
  // Extension validation
  const filename = file.name || '';
  const ext = filename.substring(filename.lastIndexOf('.')).toLowerCase();
  if (options.allowedExtensions) {
    const cleanExts = options.allowedExtensions.map(e => e.toLowerCase());
    if (!cleanExts.includes(ext)) {
      return { valid: false, error: `Unsupported file extension. Allowed: ${options.allowedExtensions.join(', ')}` };
    }
  }
  
  // MIME type validation
  if (options.allowedMimeTypes && file.type) {
    if (!options.allowedMimeTypes.includes(file.type)) {
      // Some systems map CSV to application/vnd.ms-excel, allow a fallback check
      if (ext === '.csv' && (file.type === 'application/vnd.ms-excel' || file.type === 'application/csv' || file.type === 'text/comma-separated-values')) {
        return { valid: true };
      }
      return { valid: false, error: `Unsupported file type. Allowed: ${options.allowedMimeTypes.join(', ')}` };
    }
  }
  
  return { valid: true };
}

/**
 * Validate that a value is in an allowlist.
 * 
 * @param {*} value - The value to check.
 * @param {Array} allowedValues - The allowlist.
 * @returns {boolean} True if the value is in the allowlist.
 */
export function validateEnum(value, allowedValues) {
  if (!Array.isArray(allowedValues)) return false;
  return allowedValues.includes(value);
}

/**
 * Standard input limits for the application.
 */
export const INPUT_LIMITS = {
  EMAIL: 254,
  PASSWORD: 128,
  NAME: 50,
  PHONE: 15,
  TITLE: 100,
  DESCRIPTION: 1000,
  SHORT_TEXT: 100,
  LONG_TEXT: 5000,
  SERIAL: 50,
  NUMBER_ID: 15
};

