// Build a role guard that rejects authenticated users outside the route's allowed roles.
module.exports = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Forbidden: insufficient permissions' })
  }
  return next()
}
