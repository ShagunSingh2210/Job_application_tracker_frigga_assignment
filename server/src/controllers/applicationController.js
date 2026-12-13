const { Application, STATUSES } = require('../models/Application');
const escapeRegex = require('../utils/escapeRegex');
const HttpError = require('../utils/HttpError');

/** Only these fields may be set by a client; anything else in the body is ignored. */
const ALLOWED_FIELDS = ['company', 'role', 'status', 'appliedDate', 'jobUrl', 'notes'];

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

/**
 * Copies only the allowed fields from the request body. This blocks "mass assignment",
 * where a client tries to set fields it should not control, such as _id or createdAt.
 *
 * @param {unknown} body - The parsed JSON request body.
 * @returns {Record<string, unknown>} A new object containing only allowed fields.
 */
function pickAllowedFields(body) {
  const picked = {};
  if (!body || typeof body !== 'object') {
    return picked;
  }
  for (const field of ALLOWED_FIELDS) {
    if (Object.hasOwn(body, field)) {
      picked[field] = body[field];
    }
  }
  return picked;
}

/**
 * Turns a query-string value into a positive whole number, or returns the fallback.
 *
 * @param {unknown} value - Raw query value, such as "2".
 * @param {number} fallback - Value used when the input is missing or invalid.
 * @returns {number}
 */
function toPositiveInteger(value, fallback) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

/**
 * Throws a 400 when a query parameter is present but is not a single plain string,
 * for example ?q=a&q=b (an array). This stops objects or arrays reaching a database query.
 *
 * @param {string} name - Parameter name, used in the error message.
 * @param {unknown} value - The raw value from req.query.
 * @returns {void}
 */
function assertOptionalString(name, value) {
  if (value !== undefined && typeof value !== 'string') {
    throw new HttpError(400, `Query parameter "${name}" must be a single text value`, [
      { field: name, message: 'Must be a single text value' },
    ]);
  }
}

/**
 * Builds the MongoDB filter for the list endpoint from the status and q query parameters.
 *
 * @param {{ status?: unknown, q?: unknown }} query - req.query.
 * @returns {Record<string, unknown>} A Mongoose filter object.
 */
function buildListFilter({ status, q }) {
  assertOptionalString('status', status);
  assertOptionalString('q', q);

  const filter = {};
  if (status) {
    if (!STATUSES.includes(status)) {
      throw new HttpError(400, `Invalid status "${status}"`, [
        { field: 'status', message: `Status must be one of: ${STATUSES.join(', ')}` },
      ]);
    }
    filter.status = status;
  }

  const search = q ? q.trim() : '';
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }];
  }
  return filter;
}

/**
 * Computes the share of submitted applications that reached an interview or an offer.
 * Wishlist items are excluded because they were never submitted.
 *
 * @param {Record<string, number>} byStatus - Count of applications per status.
 * @returns {number} A ratio between 0 and 1 (0 when nothing has been submitted).
 */
function calculateInterviewRate(byStatus) {
  const progressed = byStatus.Interview + byStatus.Offer;
  const submitted = byStatus.Applied + byStatus.Interview + byStatus.Offer + byStatus.Rejected;
  return submitted === 0 ? 0 : progressed / submitted;
}

/**
 * GET /api/applications — a filtered, searched and paginated list, newest activity first.
 *
 * @type {import('express').RequestHandler}
 */
async function listApplications(req, res) {
  const filter = buildListFilter(req.query);
  const page = toPositiveInteger(req.query.page, DEFAULT_PAGE);
  const limit = Math.min(toPositiveInteger(req.query.limit, DEFAULT_LIMIT), MAX_LIMIT);

  const [data, total] = await Promise.all([
    // _id is a tie-breaker so items with the same updatedAt keep a stable order across pages.
    Application.find(filter).sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
}

/**
 * GET /api/applications/stats — totals per status and the interview rate.
 * Uses an aggregation so MongoDB does the counting in one query.
 *
 * @type {import('express').RequestHandler}
 */
async function getStats(req, res) {
  const groups = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);

  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const { _id: status, count } of groups) {
    if (Object.hasOwn(byStatus, status)) {
      byStatus[status] = count;
    }
  }
  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);

  res.json({ total, byStatus, interviewRate: calculateInterviewRate(byStatus) });
}

/**
 * GET /api/applications/:id — one application, or 404.
 *
 * @type {import('express').RequestHandler}
 */
async function getApplication(req, res) {
  const application = await Application.findById(req.params.id);
  if (!application) {
    throw new HttpError(404, 'Application not found');
  }
  res.json(application);
}

/**
 * POST /api/applications — creates an application from the allowed fields.
 *
 * @type {import('express').RequestHandler}
 */
async function createApplication(req, res) {
  const application = await Application.create(pickAllowedFields(req.body));
  res.status(201).json(application);
}

/**
 * PATCH /api/applications/:id — updates only the fields sent, with full validation.
 *
 * @type {import('express').RequestHandler}
 */
async function updateApplication(req, res) {
  const application = await Application.findByIdAndUpdate(req.params.id, pickAllowedFields(req.body), {
    // Return the updated document. Mongoose 9 renamed the older `new: true` option to this.
    returnDocument: 'after',
    // Apply the schema's validation rules to updates too (they only run on create by default).
    runValidators: true,
  });
  if (!application) {
    throw new HttpError(404, 'Application not found');
  }
  res.json(application);
}

/**
 * DELETE /api/applications/:id — removes an application and returns its id.
 *
 * @type {import('express').RequestHandler}
 */
async function deleteApplication(req, res) {
  const application = await Application.findByIdAndDelete(req.params.id);
  if (!application) {
    throw new HttpError(404, 'Application not found');
  }
  res.json({ id: application.id });
}

module.exports = {
  listApplications,
  getStats,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
};
