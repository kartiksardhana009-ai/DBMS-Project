// ============================================================
//  middleware/auth.js  —  JWT verification middleware
// ============================================================

const jwt = require('jsonwebtoken');

/**
 * authenticate  — verifies Bearer token, attaches req.user
 */
exports.authenticate = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer '))
    return res.status(401).json({ error: 'Authentication required.' });

  const token = header.split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

/**
 * adminOnly  — restricts route to admin role
 */
exports.adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin')
    return res.status(403).json({ error: 'Admin access required.' });
  next();
};
