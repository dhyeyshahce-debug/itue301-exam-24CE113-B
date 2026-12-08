// Log completed HTTP responses, including elapsed time, for local request tracing.
module.exports = function requestLogger(req, res, next) {
  const start = Date.now()
  res.on('finish', () => {
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${Date.now() - start} ms]`)
  })
  next()
}
