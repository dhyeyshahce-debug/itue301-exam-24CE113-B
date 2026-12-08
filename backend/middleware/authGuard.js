const jwt = require('jsonwebtoken')

// Verify the caller's bearer token before allowing access to protected route handlers.
module.exports = function authGuard(req, res, next) {
  const authorization = req.headers.authorization || ''
  // This expression accepts only the conventional Bearer scheme followed by a non-empty token.
  const match = authorization.match(/^Bearer\s+(.+)$/i)
  if (!match) {
    return res.status(401).json({ success: false, message: 'Authorization token is required' })
  }

  try {
    const decoded = jwt.verify(match[1], process.env.JWT_SECRET)
    req.user = { id: decoded.id, role: decoded.role }
    return next()
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired authorization token' })
  }
}
