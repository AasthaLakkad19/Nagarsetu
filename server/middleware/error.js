const { ZodError } = require('zod');
exports.notFound = (req, res) => res.status(404).json({ success: false, message: 'Route not found' });
exports.errorHandler = (err, req, res, next) => {
  if (err instanceof ZodError)
    return res.status(400).json({ success: false, message: 'Validation failed', errors: err.errors.map(e => ({ field: e.path.join('.'), message: e.message })) });
  if (err.code === 11000) return res.status(409).json({ success: false, message: 'Duplicate value: record already exists' });
  if (err.name === 'CastError') return res.status(400).json({ success: false, message: 'Invalid identifier' });
  if (err.name === 'MulterError') return res.status(400).json({ success: false, message: err.message });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ success: false, message: status === 500 ? 'Internal server error' : err.message, ...(err.appCode ? { code: err.appCode } : {}) });
};
