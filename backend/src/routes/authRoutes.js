const express = require('express');
const User = require('../models/User');
const Group = require('../models/Group');
const { signToken, authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/auth/login
 * Login with email and password
 * Returns JWT token with user info
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email }).populate('group_id');

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.is_active) {
      return res.status(403).json({ message: 'Your account has been deactivated' });
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Build JWT payload
    const payload = {
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      group_id: user.group_id ? user.group_id._id : null,
      group_name: user.group_id ? user.group_id.name : null
    };

    const token = signToken(payload, process.env.JWT_SECRET);

    return res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        group_id: user.group_id ? user.group_id._id : null,
        group_name: user.group_id ? user.group_id.name : null,
        avatar_color: user.avatar_color
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

/**
 * GET /api/auth/me
 * Protected route - return current user info + group
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .select('-password')
      .populate('group_id');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      group_id: user.group_id ? user.group_id._id : null,
      group_name: user.group_id ? user.group_id.name : null,
      avatar_color: user.avatar_color,
      is_active: user.is_active,
      group: user.group_id ? {
        _id: user.group_id._id,
        name: user.group_id.name,
        description: user.group_id.description,
        telegram_channel_id: user.group_id.telegram_channel_id
      } : null
    });
  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({ message: 'Failed to fetch user', error: error.message });
  }
});

module.exports = router;
