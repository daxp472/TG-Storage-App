const File = require('../models/File');

/**
 * Permissions Middleware
 * Enforces group-based access control:
 * - Admin can see ALL groups and files
 * - Member can only see files from their group
 * - Member can only delete/modify their own files
 */

/**
 * Require authentication + enforce group permissions for file listing
 */
async function requireAuthWithGroupFilter(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // If admin, allow group_id filter from query params
    if (req.user.role === 'admin') {
      req.allowedGroupIds = req.query.group_id ? [req.query.group_id] : null; // null = all groups
      return next();
    }

    // If member, restrict to their group only
    if (req.user.role === 'member') {
      if (!req.user.group_id) {
        return res.status(403).json({ message: 'User not assigned to a group' });
      }
      req.allowedGroupIds = [req.user.group_id.toString()];
      return next();
    }

    return res.status(403).json({ message: 'Invalid user role' });
  } catch (error) {
    console.error('Group permission check error:', error);
    return res.status(500).json({ message: 'Permission check failed', error: error.message });
  }
}

/**
 * Verify user can delete a specific file
 */
async function verifyFileOwnership(req, res, next) {
  try {
    const file = await File.findById(req.params.id);

    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Admin can delete any file
    if (req.user.role === 'admin') {
      req.file = file;
      return next();
    }

    // Member can only delete their own files
    if (req.user.role === 'member') {
      if (file.uploaded_by.toString() !== req.user.userId.toString()) {
        return res.status(403).json({ message: 'You can only delete your own files' });
      }
      req.file = file;
      return next();
    }

    return res.status(403).json({ message: 'Unauthorized' });
  } catch (error) {
    console.error('File ownership verification error:', error);
    return res.status(500).json({ message: 'Verification failed', error: error.message });
  }
}

/**
 * Verify user can favorite a file (only the uploader can favorite)
 */
async function verifyCanFavourite(req, res, next) {
  try {
    const file = await File.findById(req.params.id);

    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Only the uploader can favorite their own files
    if (file.uploaded_by.toString() !== req.user.userId.toString()) {
      return res.status(403).json({ message: 'You can only favorite your own files' });
    }

    req.file = file;
    return next();
  } catch (error) {
    console.error('Favorite verification error:', error);
    return res.status(500).json({ message: 'Verification failed', error: error.message });
  }
}

/**
 * Verify user can share a file
 */
async function verifyCanShare(req, res, next) {
  try {
    const file = await File.findById(req.params.id);

    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Admin or uploader can share
    if (req.user.role === 'admin' || file.uploaded_by.toString() === req.user.userId.toString()) {
      req.file = file;
      return next();
    }

    return res.status(403).json({ message: 'You cannot share this file' });
  } catch (error) {
    console.error('Share verification error:', error);
    return res.status(500).json({ message: 'Verification failed', error: error.message });
  }
}

/**
 * Build MongoDB filter based on user permissions
 */
function buildFileFilter(user) {
  if (user.role === 'admin') {
    return {}; // Admin can see all files
  }

  if (user.role === 'member') {
    return { group_id: user.group_id }; // Member sees only their group's files
  }

  return { _id: null }; // Block all (shouldn't happen)
}

module.exports = {
  requireAuthWithGroupFilter,
  verifyFileOwnership,
  verifyCanFavourite,
  verifyCanShare,
  buildFileFilter
};
