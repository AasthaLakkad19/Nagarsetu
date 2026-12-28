class ApiError extends Error {
  constructor(status, message, details, appCode) { super(message); this.status = status; this.details = details; this.appCode = appCode; }
}
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
module.exports = { ApiError, asyncHandler };
