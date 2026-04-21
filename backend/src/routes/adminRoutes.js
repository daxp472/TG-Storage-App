const express = require('express');
const User = require('../models/User');
const Group = require('../models/Group');
const File = require('../models/File');
const { authenticate, isAdmin } = require('../middleware/auth');

const router = express.Router();

// Protect all admin routes
router.use(authenticate);
router.use(isAdmin);

/**
 * POST /api/admin/users
 * Create a new member account
 */
router.post('/users', async (req, res) => {
  try {
    const { name, email, password, group_id } = req.body;

    if (!name || !email || !password || !group_id) {
      return res.status(400).json({ message: 'Name, email, password, and group_id are required' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'User with this email already exists' });
    }

    // Verify group exists
    const group = await Group.findById(group_id);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const user = new User({
      name,
      email,
      password,
      role: 'member',
      group_id,
      created_by: req.user.userId,
      avatar_color: generateRandomColor()
    });

    await user.save();

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      group_id: user.group_id,
      avatar_color: user.avatar_color,
      is_active: user.is_active,
      created_at: user.created_at
    });
  } catch (error) {
    console.error('Create user error:', error);
    return res.status(500).json({ message: 'Failed to create user', error: error.message });
  }
});

/**
 * POST /api/admin/groups
 * Create a new group with Telegram channel details
 */
router.post('/groups', async (req, res) => {
  try {
    const { name, description, telegram_channel_id, telegram_bot_token, cover_image_url } = req.body;

    if (!name || !telegram_channel_id || !telegram_bot_token) {
      return res.status(400).json({ message: 'name, telegram_channel_id, and telegram_bot_token are required' });
    }

    const existingGroup = await Group.findOne({ name: String(name).trim() });
    if (existingGroup) {
      return res.status(409).json({ message: 'A group with this name already exists' });
    }

    const group = new Group({
      name: String(name).trim(),
      description: description || '',
      telegram_channel_id: String(telegram_channel_id).trim(),
      telegram_bot_token: String(telegram_bot_token).trim(),
      cover_image_url: cover_image_url || null,
      created_by: req.user.userId
    });

    await group.save();

    return res.status(201).json({
      _id: group._id,
      name: group.name,
      description: group.description,
      telegram_channel_id: group.telegram_channel_id,
      cover_image_url: group.cover_image_url,
      created_by: group.created_by,
      created_at: group.created_at
    });
  } catch (error) {
    console.error('Create group error:', error);
    return res.status(500).json({ message: 'Failed to create group', error: error.message });
  }
});

/**
 * GET /api/admin/users
 * Get all users with their group info and file count
 */
router.get('/users', async (req, res) => {
  try {
    const users = await User.find()
      .select('-password')
      .populate('group_id', 'name')
      .lean();

    // Add file count for each user
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        const fileCount = await File.countDocuments({ uploaded_by: user._id });
        return {
          ...user,
          file_count: fileCount
        };
      })
    );

    return res.json(usersWithStats);
  } catch (error) {
    console.error('Get users error:', error);
    return res.status(500).json({ message: 'Failed to fetch users', error: error.message });
  }
});

/**
 * PATCH /api/admin/users/:id
 * Update user info (name, email, password optional, group_id, is_active)
 */
router.patch('/users/:id', async (req, res) => {
  try {
    const { name, email, password, group_id, is_active } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name) user.name = name;
    if (email) user.email = email;
    if (password) user.password = password; // Will be hashed by pre-save hook
    if (group_id !== undefined) user.group_id = group_id;
    if (is_active !== undefined) user.is_active = is_active;

    await user.save();

    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      group_id: user.group_id,
      is_active: user.is_active,
      created_at: user.created_at
    });
  } catch (error) {
    console.error('Update user error:', error);
    return res.status(500).json({ message: 'Failed to update user', error: error.message });
  }
});

/**
 * DELETE /api/admin/users/:id
 * Soft delete user (set is_active to false)
 */
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent deleting yourself
    if (user._id.toString() === req.user.userId.toString()) {
      return res.status(400).json({ message: 'Cannot deactivate your own account' });
    }

    user.is_active = false;
    await user.save();

    return res.json({ message: 'User deactivated successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    return res.status(500).json({ message: 'Failed to deactivate user', error: error.message });
  }
});

/**
 * GET /api/admin/groups
 * Get all groups with member count and file count
 */
router.get('/groups', async (req, res) => {
  try {
    const groups = await Group.find()
      .populate('created_by', 'name email')
      .lean();

    const groupsWithStats = await Promise.all(
      groups.map(async (group) => {
        const memberCount = await User.countDocuments({ group_id: group._id, is_active: true });
        const fileCount = await File.countDocuments({ group_id: group._id });
        const totalSize = await File.aggregate([
          { $match: { group_id: group._id } },
          { $group: { _id: null, total: { $sum: '$size' } } }
        ]);

        return {
          ...group,
          member_count: memberCount,
          file_count: fileCount,
          storage_used: totalSize[0]?.total || 0
        };
      })
    );

    return res.json(groupsWithStats);
  } catch (error) {
    console.error('Get groups error:', error);
    return res.status(500).json({ message: 'Failed to fetch groups', error: error.message });
  }
});

/**
 * GET /api/admin/stats
 * Get overall stats: total files, storage, per-group breakdown, recent activity
 */
router.get('/stats', async (req, res) => {
  try {
    const totalFiles = await File.countDocuments();
    const totalSize = await File.aggregate([
      { $group: { _id: null, total: { $sum: '$size' } } }
    ]);

    const perGroupStats = await File.aggregate([
      {
        $group: {
          _id: '$group_id',
          file_count: { $sum: 1 },
          total_size: { $sum: '$size' }
        }
      },
      {
        $lookup: {
          from: 'groups',
          localField: '_id',
          foreignField: '_id',
          as: 'group'
        }
      },
      { $unwind: '$group' }
    ]);

    const perUserStats = await File.aggregate([
      {
        $group: {
          _id: '$uploaded_by',
          file_count: { $sum: 1 },
          total_size: { $sum: '$size' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' }
    ]);

    const recentUploads = await File.find()
      .sort({ created_at: -1 })
      .limit(20)
      .populate('uploaded_by', 'name avatar_color')
      .populate('group_id', 'name')
      .lean();

    return res.json({
      total_files: totalFiles,
      total_storage: totalSize[0]?.total || 0,
      per_group: perGroupStats.map(stat => ({
        group: stat.group.name,
        file_count: stat.file_count,
        total_size: stat.total_size
      })),
      per_user: perUserStats.map(stat => ({
        user: stat.user.name,
        file_count: stat.file_count,
        total_size: stat.total_size
      })),
      recent_uploads: recentUploads
    });
  } catch (error) {
    console.error('Get stats error:', error);
    return res.status(500).json({ message: 'Failed to fetch stats', error: error.message });
  }
});

/**
 * Helper function to generate random color for avatar
 */
function generateRandomColor() {
  const colors = [
    '#3B82F6', '#EF4444', '#10B981', '#F59E0B',
    '#8B5CF6', '#EC4899', '#06B6D4', '#6366F1'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

module.exports = router;
