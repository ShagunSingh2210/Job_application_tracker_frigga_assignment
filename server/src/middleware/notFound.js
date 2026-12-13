const HttpError = require('../utils/HttpError');

/**
 * Catches any request that no route matched and forwards a 404 to the error handler,
 * so unknown URLs get the same JSON error shape as every other failure.
 *
 * @type {import('express').RequestHandler}
 */
function notFound(req, res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;
