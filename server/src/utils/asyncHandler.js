/**
 * Wraps an async route handler so any rejected promise is passed to next(),
 * which sends it to the central error handler instead of leaving the request hanging.
 * (Express 5 also does this itself; the wrapper keeps the intent explicit and portable.)
 *
 * @param {(req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => Promise<void>} handler
 * @returns {import('express').RequestHandler} A handler that forwards errors to next().
 */
function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
