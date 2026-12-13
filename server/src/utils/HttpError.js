/**
 * An error that already knows which HTTP status code it should produce.
 * Controllers and middleware throw it; the central error handler turns it into JSON.
 */
class HttpError extends Error {
  /**
   * @param {number} statusCode - HTTP status code, such as 400 or 404.
   * @param {string} message - Human-readable explanation sent to the client.
   * @param {{ field: string, message: string }[]} [errors] - Optional per-field details.
   */
  constructor(statusCode, message, errors = []) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

module.exports = HttpError;
