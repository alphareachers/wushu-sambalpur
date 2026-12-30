// @ts-check
/**
 * Wraps async Express route handlers and forwards rejected promises to Express error middleware.
 * @param {import("express").RequestHandler} fn
 * @returns {import("express").RequestHandler}
 */
export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
