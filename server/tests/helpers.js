const { Application } = require('../src/models/Application');

/**
 * Builds a valid application payload, with any fields overridden for a specific test.
 *
 * @param {object} [overrides] - Fields to replace.
 * @returns {object}
 */
function buildApplication(overrides = {}) {
  return {
    company: 'Northwind Analytics',
    role: 'Data scientist',
    status: 'Applied',
    appliedDate: '2026-01-15',
    jobUrl: 'https://example.com/jobs/1',
    notes: 'Applied through the careers page.',
    ...overrides,
  };
}

/**
 * Inserts applications one by one, so each gets a later updatedAt than the one before.
 *
 * @param {object[]} overridesList - One overrides object per application.
 * @returns {Promise<import('mongoose').Document[]>} The saved documents, oldest first.
 */
async function insertApplications(overridesList) {
  const saved = [];
  for (const overrides of overridesList) {
    saved.push(await Application.create(buildApplication(overrides)));
  }
  return saved;
}

/**
 * Returns an ISO date string the given number of days from now.
 *
 * @param {number} days - Positive for the future, negative for the past.
 * @returns {string}
 */
function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Resolves after a short pause, used to guarantee a later timestamp.
 *
 * @param {number} ms - Milliseconds to wait.
 * @returns {Promise<void>}
 */
function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

module.exports = { buildApplication, insertApplications, daysFromNow, wait };
