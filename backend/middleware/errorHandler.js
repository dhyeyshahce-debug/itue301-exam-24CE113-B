// Return the consistent JSON response for requests that do not match an API route.
function notFoundHandler(req, res) {
  return res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` })
}

// Map common Mongoose and database failures to useful HTTP errors without exposing stack traces.
function globalErrorHandler(err, req, res, next) {
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((error) => error.message)
    return res.status(400).json({ success: false, message: errors.join(', '), errors })
  }
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: `Duplicate value for ${Object.keys(err.keyValue || {}).join(', ')}` })
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}: ${err.value}` })
  }
  const statusCode = err.statusCode || 500
  return res.status(statusCode).json({ success: false, message: err.message || 'Internal Server Error' })
}

module.exports = { notFoundHandler, globalErrorHandler }
