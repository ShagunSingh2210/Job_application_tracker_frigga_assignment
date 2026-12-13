const mongoose = require('mongoose');
const HttpError = require('../utils/HttpError');

const GENERIC_SERVER_MESSAGE = 'Something went wrong on our side. Please try again.';

/**
 * Converts a Mongoose ValidationError into a list of { field, message } pairs.
 *
 * @param {mongoose.Error.ValidationError} error
 * @returns {{ field: string, message: string }[]}
 */
function toFieldErrors(error) {
  return Object.values(error.errors).map((fieldError) => ({
    field: fieldError.path,
    message: fieldError.message,
  }));
}

/**
 * Decides the status code, message and field errors for any error thrown in the app.
 * Known, client-caused errors become 4xx responses; everything else becomes a 500.
 *
 * @param {Error & { type?: string, status?: number, expose?: boolean }} error
 * @returns {{ statusCode: number, message: string, errors: { field: string, message: string }[] }}
 */
function describeError(error) {
  if (error instanceof HttpError) {
    return { statusCode: error.statusCode, message: error.message, errors: error.errors };
  }
  if (error instanceof mongoose.Error.ValidationError) {
    return { statusCode: 400, message: 'Some fields are invalid', errors: toFieldErrors(error) };
  }
  if (error instanceof mongoose.Error.CastError) {
    return { statusCode: 400, message: `Invalid value for ${error.path}`, errors: [{ field: error.path, message: `Invalid value for ${error.path}` }] };
  }
  // Errors raised by express.json() while reading the request body.
  if (error.type === 'entity.parse.failed') {
    return { statusCode: 400, message: 'Request body is not valid JSON', errors: [] };
  }
  if (error.type === 'entity.too.large') {
    return { statusCode: 413, message: 'Request body is too large', errors: [] };
  }
  if (error.expose && error.status >= 400 && error.status < 500) {
    return { statusCode: error.status, message: error.message, errors: [] };
  }
  return { statusCode: 500, message: GENERIC_SERVER_MESSAGE, errors: [] };
}

/**
 * The single place where errors become HTTP responses. Every error response has the
 * shape { message, errors }. Unexpected errors are logged on the server only, so internal
 * details never leak to the browser.
 * Express recognises error handlers by their four parameters, so `next` must stay.
 *
 * @type {import('express').ErrorRequestHandler}
 */
function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }
  const { statusCode, message, errors } = describeError(error);
  if (statusCode >= 500) {
    console.error(error);
  }
  res.status(statusCode).json({ message, errors });
}

module.exports = errorHandler;
