const HttpError = require('../utils/HttpError');

// A MongoDB ObjectId is exactly 24 hexadecimal characters.
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

/**
 * Rejects requests whose :id route parameter is not a well-formed MongoDB ObjectId,
 * so malformed ids get a clear 400 instead of reaching the database.
 *
 * @type {import('express').RequestHandler}
 */
function validateObjectId(req, res, next) {
  if (!OBJECT_ID_PATTERN.test(req.params.id)) {
    next(new HttpError(400, 'Invalid application id', [{ field: 'id', message: 'Id must be a 24-character hex string' }]));
    return;
  }
  next();
}

module.exports = validateObjectId;
