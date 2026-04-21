const express = require('express');
const fs = require('fs/promises');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const archiver = require('archiver');
const axios = require('axios');
const File = require('../models/File');
const Album = require('../models/Album');
const Group = require('../models/Group');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const {
  verifyFileOwnership,
  verifyCanFavourite,
  verifyCanShare,
  buildFileFilter
} = require('../middleware/permissions');
const { getFreshDownloadUrl, uploadToTelegram } = require('../utils/telegram');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', '..', 'uploads');

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniquePrefix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniquePrefix}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 300 * 1024 * 1024 // 300MB for videos
  }
});

function parseTags(tagsValue) {
  if (!tagsValue) {
    return [];
  }

  if (Array.isArray(tagsValue)) {
    return tagsValue.map((tag) => String(tag).trim()).filter(Boolean);
  }

  return String(tagsValue)
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function detectType({ explicitType, mimeType }) {
  if (['photo', 'video', 'document'].includes(explicitType)) {
    return explicitType;
  }

  if (mimeType?.startsWith('video/')) {
    return 'video';
  }

  if (mimeType?.startsWith('image/')) {
    return 'photo';
  }

  return 'document';
}

/**
 * POST /api/upload
 * Upload a file to Telegram and save metadata
 * Auto-detect file type, handle video validation
 */
router.post('/upload', authenticate, upload.single('file'), async (req, res, next) => {
  const file = req.file;

  if (!file) {
    return res.status(400).json({ message: 'File is required' });
  }

  const originalName = req.body.original_name || file.originalname;
  const description = req.body.description ? String(req.body.description) : '';
  const tags = parseTags(req.body.tags);
  const albumId = req.body.album_id || null;
  const requestedGroupId = req.body.group_id || null;
  const type = detectType({ explicitType: req.body.type, mimeType: file.mimetype });

  // Validate video size
  if (type === 'video' && file.size > 300 * 1024 * 1024) {
    await fs.unlink(file.path).catch(() => {});
    return res.status(413).json({ message: 'Video file exceeds 300MB limit' });
  }

  try {
    // Resolve upload group:
    // - members always upload to their assigned group
    // - admins can explicitly choose a group
    const user = await User.findById(req.user.userId);
    const uploadGroupId = req.user.role === 'admin' ? requestedGroupId : user?.group_id;

    if (!uploadGroupId) {
      await fs.unlink(file.path).catch(() => {});
      return res.status(403).json({ message: 'A destination group is required for upload' });
    }

    if (req.user.role === 'member' && user?.group_id && uploadGroupId.toString() !== user.group_id.toString()) {
      await fs.unlink(file.path).catch(() => {});
      return res.status(403).json({ message: 'You can only upload to your own group' });
    }

    const group = await Group.findById(uploadGroupId);
    if (!group) {
      await fs.unlink(file.path).catch(() => {});
      return res.status(404).json({ message: 'Group not found' });
    }

    if (albumId) {
      const album = await Album.findById(albumId);
      if (!album) {
        await fs.unlink(file.path).catch(() => {});
        return res.status(404).json({ message: 'Album not found' });
      }

      if (album.group_id.toString() !== group._id.toString()) {
        await fs.unlink(file.path).catch(() => {});
        return res.status(400).json({ message: 'Album must belong to the selected group' });
      }
    }

    // Upload to group's Telegram channel
    const telegramMeta = await uploadToTelegram({
      localFilePath: file.path,
      originalName,
      mimeType: file.mimetype,
      type,
      caption: description || undefined,
      botToken: group.telegram_bot_token,
      channelId: group.telegram_channel_id
    });

    const createdFile = await File.create({
      file_id: telegramMeta.file_id,
      file_unique_id: telegramMeta.file_unique_id,
      original_name: originalName,
      mime_type: file.mimetype,
      size: file.size,
      type,
      tags,
      description,
      telegram_message_id: telegramMeta.telegram_message_id,
      thumbnail_file_id: telegramMeta.thumbnail_file_id || '',
      uploaded_by: req.user.userId,
      group_id: group._id,
      album_id: albumId || null,
      duration: telegramMeta.duration || null,
      width: telegramMeta.width || null,
      height: telegramMeta.height || null
    });

    return res.status(201).json({
      file: await createdFile.populate('uploaded_by', 'name avatar_color')
    });
  } catch (error) {
    return next(error);
  } finally {
    await fs.unlink(file.path).catch(() => {});
  }
});

/**
 * GET /api/files
 * List files with group filtering and permission checks
 * Filters: ?type=photo/video/document, ?tag=xxx, ?search=xxx, ?album_id=xxx, ?favourite=true
 * Admin can filter by ?group_id=xxx
 */
router.get('/files', authenticate, async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const { type, tag, search, album_id, favourite, uploader_id, sort } = req.query;

    let filter = buildFileFilter(req.user);

    // Admin can filter by group_id
    if (req.user.role === 'admin' && req.query.group_id) {
      filter.group_id = req.query.group_id;
    }

    if (['photo', 'video', 'document'].includes(type)) {
      filter.type = type;
    }

    if (tag) {
      filter.tags = String(tag).trim();
    }

    if (album_id) {
      filter.album_id = album_id;
    }

    if (favourite === 'true') {
      filter.is_favourite = true;
    }

    // Admin can filter by uploader
    if (req.user.role === 'admin' && uploader_id) {
      filter.uploaded_by = uploader_id;
    }

    if (search) {
      const regex = new RegExp(escapeRegExp(String(search).trim()), 'i');
      filter.$or = [
        { original_name: regex },
        { description: regex },
        { tags: regex }
      ];
    }

    // Sorting: 'newest' | 'oldest' | 'largest'
    const sortBy = { created_at: -1 };
    if (sort === 'oldest') {
      sortBy.created_at = 1;
    } else if (sort === 'largest') {
      sortBy.size = -1;
    }

    const [items, total] = await Promise.all([
      File.find(filter)
        .populate('uploaded_by', 'name avatar_color')
        .populate('album_id', 'name')
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      File.countDocuments(filter)
    ]);

    return res.json({
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/files/:id
 * Get single file with fresh download URL
 * Checks group permissions
 */
router.get('/files/:id', authenticate, async (req, res, next) => {
  try {
    const fileRecord = await File.findById(req.params.id)
      .populate('uploaded_by', 'name avatar_color')
      .populate('album_id', 'name');

    if (!fileRecord) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Check permissions
    const userFilter = buildFileFilter(req.user);
    const allowedGroups = Object.values(userFilter).filter(v => v !== true);

    if (allowedGroups.length > 0 && !allowedGroups.includes(fileRecord.group_id.toString())) {
      return res.status(403).json({ message: 'You do not have access to this file' });
    }

    const downloadUrl = await getFreshDownloadUrl(fileRecord.file_id);

    return res.json({
      file: fileRecord.toObject(),
      downloadUrl
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/files/:id/stream
 * Stream video file with range request support for seeking
 * Proxy to Telegram to enable HTML5 video seeking
 */
router.get('/files/:id/stream', authenticate, async (req, res, next) => {
  try {
    const fileRecord = await File.findById(req.params.id);

    if (!fileRecord) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Check permissions
    const userFilter = buildFileFilter(req.user);
    const allowedGroups = Object.values(userFilter).filter(v => v !== true);

    if (allowedGroups.length > 0 && !allowedGroups.includes(fileRecord.group_id.toString())) {
      return res.status(403).json({ message: 'You do not have access to this file' });
    }

    // Get fresh download URL from Telegram
    const downloadUrl = await getFreshDownloadUrl(fileRecord.file_id);

    // Proxy the file with range request support
    const response = await axios.get(downloadUrl, {
      responseType: 'stream',
      headers: req.headers
    });

    // Set proper headers
    res.setHeader('Content-Type', response.headers['content-type']);
    res.setHeader('Content-Length', response.headers['content-length']);
    res.setHeader('Accept-Ranges', 'bytes');

    // Handle range requests
    const range = req.headers.range;
    if (range && response.headers['content-length']) {
      const fileSize = parseInt(response.headers['content-length'], 10);
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
      res.setHeader('Content-Length', end - start + 1);
      res.status(206);
    }

    response.data.pipe(res);
    response.data.on('error', (error) => {
      console.error('Stream error:', error);
      res.status(500).json({ message: 'Stream failed' });
    });
  } catch (error) {
    console.error('Stream error:', error);
    return next(error);
  }
});

/**
 * DELETE /api/files/:id
 * Delete a file - admin can delete any, members only their own
 */
router.delete('/files/:id', authenticate, verifyFileOwnership, async (req, res, next) => {
  try {
    await File.findByIdAndDelete(req.params.id);
    return res.json({ message: 'File deleted successfully' });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/files/:id/favourite
 * Toggle favourite status for a file (only uploader can favourite)
 */
router.post('/files/:id/favourite', authenticate, verifyCanFavourite, async (req, res, next) => {
  try {
    const file = req.file;
    file.is_favourite = !file.is_favourite;
    await File.findByIdAndUpdate(req.params.id, { is_favourite: file.is_favourite });

    return res.json({
      file_id: file._id,
      is_favourite: file.is_favourite
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/files/:id/share
 * Generate a shareable link with 24hr expiry
 */
router.post('/files/:id/share', authenticate, verifyCanShare, async (req, res, next) => {
  try {
    const shareToken = uuidv4().replace(/-/g, '');
    const shareExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await File.findByIdAndUpdate(req.params.id, {
      share_token: shareToken,
      share_expires_at: shareExpiresAt
    });

    const appUrl = process.env.APP_URL || 'https://app.example.com';
    const shareUrl = `${appUrl}/shared/${shareToken}`;

    return res.json({
      share_token: shareToken,
      share_url: shareUrl,
      share_expires_at: shareExpiresAt
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/shared/:token
 * PUBLIC route - download shared file without auth
 * Checks expiry and returns fresh download URL
 */
router.get('/shared/:token', async (req, res, next) => {
  try {
    const { token } = req.params;

    const file = await File.findOne({
      share_token: token,
      share_expires_at: { $gt: new Date() }
    });

    if (!file) {
      return res.status(410).json({ message: 'This link has expired or is invalid' });
    }

    const downloadUrl = await getFreshDownloadUrl(file.file_id);

    return res.json({
      file: {
        _id: file._id,
        original_name: file.original_name,
        size: file.size,
        type: file.type,
        mime_type: file.mime_type,
        thumbnail_file_id: file.thumbnail_file_id,
        share_expires_at: file.share_expires_at
      },
      downloadUrl
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/files/bulk-download
 * Download multiple files as ZIP
 * Body: { file_ids: [...] }
 */
router.post('/files/bulk-download', authenticate, async (req, res, next) => {
  try {
    const { file_ids } = req.body;

    if (!Array.isArray(file_ids) || file_ids.length === 0) {
      return res.status(400).json({ message: 'file_ids array is required' });
    }

    // Get files and verify permissions
    const userFilter = buildFileFilter(req.user);
    const query = { _id: { $in: file_ids }, ...userFilter };

    const files = await File.find(query).limit(100); // Limit to 100 files per download

    if (files.length === 0) {
      return res.status(404).json({ message: 'No accessible files found' });
    }

    // Set headers for ZIP download
    const zipName = `media_export_${new Date().toISOString().split('T')[0]}.zip`;
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);

    // Create archive
    const archive = archiver('zip', { zlib: { level: 5 } });

    archive.on('error', (error) => {
      console.error('Archive error:', error);
      res.status(500).json({ message: 'Failed to create archive' });
    });

    archive.pipe(res);

    // Add files to archive
    for (const file of files) {
      try {
        const downloadUrl = await getFreshDownloadUrl(file.file_id);
        const fileStream = await axios.get(downloadUrl, { responseType: 'stream' });

        archive.append(fileStream.data, { name: file.original_name });
      } catch (error) {
        console.error(`Failed to add file ${file._id} to archive:`, error);
      }
    }

    await archive.finalize();
  } catch (error) {
    return next(error);
  }
});

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = router;
