const express = require('express');
const Album = require('../models/Album');
const File = require('../models/File');
const { authenticate, isAdmin } = require('../middleware/auth');
const { buildFileFilter } = require('../middleware/permissions');

const router = express.Router();

/**
 * POST /api/albums
 * Create a new album
 * Only members of a group (or admin) can create albums in that group
 */
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { name, description, group_id } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Name is required' });
    }

    const targetGroupId = req.user.role === 'admin' ? group_id : req.user.group_id;

    if (!targetGroupId) {
      return res.status(400).json({ message: 'group_id is required' });
    }

    // Check if user has permission to create album in this group
    if (req.user.role === 'member' && req.user.group_id.toString() !== targetGroupId.toString()) {
      return res.status(403).json({ message: 'You can only create albums in your own group' });
    }

    const album = new Album({
      name,
      description: description || '',
      group_id: targetGroupId,
      created_by: req.user.userId,
      file_count: 0
    });

    await album.save();
    await album.populate('created_by', 'name avatar_color');

    return res.status(201).json(album);
  } catch (error) {
    console.error('Create album error:', error);
    return res.status(500).json({ message: 'Failed to create album', error: error.message });
  }
});

/**
 * GET /api/albums
 * List albums with permission checks
 * Admin: all albums, with optional ?group_id filter
 * Member: only their group's albums
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

    let filter = {};

    if (req.user.role === 'admin') {
      // Admin can filter by group_id
      if (req.query.group_id) {
        filter.group_id = req.query.group_id;
      }
    } else if (req.user.role === 'member') {
      // Member sees only their group's albums
      filter.group_id = req.user.group_id;
    }

    const [albums, total] = await Promise.all([
      Album.find(filter)
        .populate('created_by', 'name avatar_color')
        .populate('cover_file_id', 'thumbnail_file_id original_name')
        .sort({ created_at: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Album.countDocuments(filter)
    ]);

    return res.json({
      albums,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Get albums error:', error);
    return res.status(500).json({ message: 'Failed to fetch albums', error: error.message });
  }
});

/**
 * PATCH /api/albums/:id
 * Update album (name or description)
 * Only admin or album creator can update
 */
router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const { name, description } = req.body;

    const album = await Album.findById(req.params.id);
    if (!album) {
      return res.status(404).json({ message: 'Album not found' });
    }

    // Check permissions
    const isCreator = album.created_by.toString() === req.user.userId.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isCreator && !isAdmin) {
      return res.status(403).json({ message: 'Only admin or album creator can update' });
    }

    if (name) album.name = name;
    if (description !== undefined) album.description = description;

    await album.save();

    return res.json(album);
  } catch (error) {
    console.error('Update album error:', error);
    return res.status(500).json({ message: 'Failed to update album', error: error.message });
  }
});

/**
 * DELETE /api/albums/:id
 * Delete album - does NOT delete files, just removes album_id reference
 * Only admin or album creator can delete
 */
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const album = await Album.findById(req.params.id);
    if (!album) {
      return res.status(404).json({ message: 'Album not found' });
    }

    // Check permissions
    const isCreator = album.created_by.toString() === req.user.userId.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isCreator && !isAdmin) {
      return res.status(403).json({ message: 'Only admin or album creator can delete' });
    }

    // Unset album_id from all files in this album
    await File.updateMany({ album_id: req.params.id }, { album_id: null });

    await Album.findByIdAndDelete(req.params.id);

    return res.json({ message: 'Album deleted successfully' });
  } catch (error) {
    console.error('Delete album error:', error);
    return res.status(500).json({ message: 'Failed to delete album', error: error.message });
  }
});

/**
 * PATCH /api/albums/:id/file
 * Move a file to an album or remove from album
 * Body: { album_id } or { album_id: null } to remove
 */
router.patch('/:id/file', authenticate, async (req, res, next) => {
  try {
    const { file_id, album_id } = req.body;

    if (!file_id) {
      return res.status(400).json({ message: 'file_id is required' });
    }

    const file = await File.findById(file_id);
    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Check if user has permission to move this file
    if (req.user.role === 'member' && file.uploaded_by.toString() !== req.user.userId.toString()) {
      return res.status(403).json({ message: 'You can only move your own files' });
    }

    // Verify album exists in same group if provided
    if (album_id) {
      const album = await Album.findById(album_id);
      if (!album || album.group_id.toString() !== file.group_id.toString()) {
        return res.status(404).json({ message: 'Album not found in this group' });
      }

      file.album_id = album_id;
      album.file_count = (album.file_count || 0) + 1;
      await album.save();
    } else {
      // Remove from album
      if (file.album_id) {
        const album = await Album.findById(file.album_id);
        if (album) {
          album.file_count = Math.max(0, (album.file_count || 1) - 1);
          await album.save();
        }
      }
      file.album_id = null;
    }

    await file.save();

    return res.json({
      file_id: file._id,
      album_id: file.album_id
    });
  } catch (error) {
    console.error('Move file to album error:', error);
    return res.status(500).json({ message: 'Failed to move file', error: error.message });
  }
});

module.exports = router;
