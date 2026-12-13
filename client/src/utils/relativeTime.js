const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

// Largest unit first, so the first one that fits gives the most natural wording.
const UNITS = [
  { unit: 'year', seconds: 365 * 24 * 60 * 60 },
  { unit: 'month', seconds: 30 * 24 * 60 * 60 },
  { unit: 'week', seconds: 7 * 24 * 60 * 60 },
  { unit: 'day', seconds: 24 * 60 * 60 },
  { unit: 'hour', seconds: 60 * 60 },
  { unit: 'minute', seconds: 60 },
];

/**
 * Describes how long ago a timestamp was, for example "5 minutes ago" or "yesterday".
 *
 * @param {string | null | undefined} isoString - ISO timestamp from the API.
 * @param {number} [now] - Current time in milliseconds (defaults to Date.now()).
 * @returns {string} A short relative description, or an empty string for a missing value.
 */
export function relativeTime(isoString, now = Date.now()) {
  const time = isoString ? new Date(isoString).getTime() : NaN;
  if (Number.isNaN(time)) {
    return '';
  }
  const secondsAgo = Math.round((time - now) / 1000);
  const match = UNITS.find(({ seconds }) => Math.abs(secondsAgo) >= seconds);
  if (!match) {
    return 'just now';
  }
  return formatter.format(Math.round(secondsAgo / match.seconds), match.unit);
}
