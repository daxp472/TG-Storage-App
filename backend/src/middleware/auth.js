const jwt = require('jsonwebtoken');

function signToken(payload, secret) {
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Missing authorization token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

/**
 * Middleware to check if user is admin
 */
function isAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'This action requires admin privileges' });
  }
  return next();
}

/**
 * Middleware to enforce group-based permissions on file access
 * Admin → can see ALL groups
 * Member → can only see files from their group
 */
function checkGroupPermissions(req, res, next) {
  // If admin, allow all groups
  if (req.user.role === 'admin') {
    return next();
  }

  // If member, restrict to their group
  if (req.user.role === 'member') {
    // Store group_id in request for filtering
    req.group_id = req.user.group_id;
    return next();
  }

  return res.status(403).json({ message: 'Unauthorized' });
}

/**
 * Middleware to check if user can delete a specific file
 * Admin → can delete any file
 * Member → can only delete their own files
 */
function canDeleteFile(uploadedBy) {
  return (req, res, next) => {
    if (req.user.role === 'admin') {
      return next();
    }

    if (req.user.role === 'member' && req.user.userId.toString() === uploadedBy.toString()) {
      return next();
    }

    return res.status(403).json({ message: 'You can only delete your own files' });
  };
}

module.exports = {
  authenticate,
  signToken,
  isAdmin,
  checkGroupPermissions,
  canDeleteFile
};
