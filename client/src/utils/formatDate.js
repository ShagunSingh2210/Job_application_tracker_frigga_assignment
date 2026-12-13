// Applied dates are stored as midnight UTC, so they are displayed in UTC too.
// Formatting them in local time would shift the day for users west of UTC.
const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

// Timestamps such as updatedAt are real moments in time, so they use the user's local zone.
const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Parses an ISO string into a Date, or returns null when it is missing or invalid.
 *
 * @param {string | null | undefined} isoString
 * @returns {Date | null}
 */
function parseDate(isoString) {
  if (!isoString) {
    return null;
  }
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formats a calendar date such as an applied date, for example "13 Dec 2026".
 *
 * @param {string | null | undefined} isoString - ISO date from the API.
 * @returns {string} The formatted date, or an empty string when there is none.
 */
export function formatDate(isoString) {
  const date = parseDate(isoString);
  return date ? DATE_FORMAT.format(date) : '';
}

/**
 * Formats a timestamp with its time, for example "13 Dec 2026, 14:05".
 *
 * @param {string | null | undefined} isoString - ISO timestamp from the API.
 * @returns {string} The formatted date and time, or an empty string.
 */
export function formatDateTime(isoString) {
  const date = parseDate(isoString);
  return date ? DATE_TIME_FORMAT.format(date) : '';
}

/**
 * Converts an ISO date from the API into the "YYYY-MM-DD" value a date input expects.
 * Taking the first ten characters avoids any time-zone conversion.
 *
 * @param {string | null | undefined} isoString
 * @returns {string} "YYYY-MM-DD", or an empty string.
 */
export function toDateInputValue(isoString) {
  return parseDate(isoString) ? isoString.slice(0, 10) : '';
}

/**
 * Today's date in the user's own time zone, as "YYYY-MM-DD".
 *
 * @returns {string}
 */
export function todayInputValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
