const axios = require('axios');
const FormData = require('form-data');

function requireTelegramConfig() {
  if (!process.env.BOT_TOKEN) {
    throw new Error('BOT_TOKEN is required');
  }

  if (!process.env.FRIENDS_CHANNEL_ID && !process.env.FAMILY_CHANNEL_ID) {
    throw new Error('At least one of FRIENDS_CHANNEL_ID or FAMILY_CHANNEL_ID is required');
  }
}

function buildApiUrl(method, botToken) {
  const token = botToken || process.env.BOT_TOKEN;
  if (!token) {
    throw new Error('BOT_TOKEN is required');
  }
  return `https://api.telegram.org/bot${token}/${method}`;
}

function buildFileUrl(filePath, botToken) {
  const token = botToken || process.env.BOT_TOKEN;
  if (!token) {
    throw new Error('BOT_TOKEN is required');
  }
  return `https://api.telegram.org/file/bot${token}/${filePath}`;
}

function pickFileMetaFromTelegramMessage(type, message) {
  if (!message) {
    throw new Error('Telegram did not return a message payload');
  }

  if (type === 'photo') {
    const photos = Array.isArray(message.photo) ? message.photo : [];
    const largestPhoto = photos[photos.length - 1];

    if (!largestPhoto) {
      throw new Error('Telegram did not return photo metadata');
    }

    return {
      file_id: largestPhoto.file_id,
      file_unique_id: largestPhoto.file_unique_id,
      telegram_message_id: message.message_id,
      thumbnail_file_id: ''
    };
  }

  if (type === 'video') {
    const video = message.video;

    if (!video) {
      throw new Error('Telegram did not return video metadata');
    }

    return {
      file_id: video.file_id,
      file_unique_id: video.file_unique_id,
      telegram_message_id: message.message_id,
      thumbnail_file_id: video.thumbnail?.file_id || video.thumb?.file_id || '',
      duration: video.duration || null,
      width: video.width || null,
      height: video.height || null
    };
  }

  const document = message.document;

  if (!document) {
    throw new Error('Telegram did not return document metadata');
  }

  return {
    file_id: document.file_id,
    file_unique_id: document.file_unique_id,
    telegram_message_id: message.message_id,
    thumbnail_file_id: document.thumbnail?.file_id || document.thumb?.file_id || ''
  };
}

/**
 * Upload file to Telegram
 * @param {Object} options
 * @param {string} options.localFilePath - Path to file on disk
 * @param {string} options.originalName - Original filename
 * @param {string} options.mimeType - MIME type
 * @param {string} options.type - 'photo' | 'video' | 'document'
 * @param {string} options.caption - Optional caption
 * @param {string} options.botToken - Optional bot token (uses env var if not provided)
 * @param {string} options.channelId - Optional channel ID (uses env var if not provided)
 */
async function uploadToTelegram({
  localFilePath,
  originalName,
  mimeType,
  type,
  caption,
  botToken,
  channelId
}) {
  const token = botToken || process.env.BOT_TOKEN;
  const chatId = channelId || process.env.FRIENDS_CHANNEL_ID;

  if (!token || !chatId) {
    throw new Error('BOT_TOKEN and CHANNEL_ID (or FRIENDS_CHANNEL_ID/FAMILY_CHANNEL_ID) are required');
  }

  const form = new FormData();
  const method = type === 'photo' ? 'sendPhoto' : type === 'video' ? 'sendVideo' : 'sendDocument';
  const fieldName = type === 'photo' ? 'photo' : type === 'video' ? 'video' : 'document';

  form.append('chat_id', chatId);
  if (caption) {
    form.append('caption', caption);
  }

  form.append(fieldName, require('fs').createReadStream(localFilePath), {
    filename: originalName,
    contentType: mimeType || 'application/octet-stream'
  });

  const response = await axios.post(buildApiUrl(method, token), form, {
    headers: form.getHeaders(),
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
    timeout: 0,
    validateStatus: (status) => status >= 200 && status < 500
  });

  if (!response.data || !response.data.ok) {
    const description = response.data?.description || 'Telegram upload failed';
    throw new Error(description);
  }

  const telegramMeta = pickFileMetaFromTelegramMessage(type, response.data.result);
  return telegramMeta;
}

/**
 * Get fresh download URL for a file
 * @param {string} fileId - Telegram file ID
 * @param {string} botToken - Optional bot token (uses env var if not provided)
 */
async function getFreshDownloadUrl(fileId, botToken) {
  const token = botToken || process.env.BOT_TOKEN;

  if (!token) {
    throw new Error('BOT_TOKEN is required');
  }

  const response = await axios.get(buildApiUrl('getFile', token), {
    params: { file_id: fileId },
    validateStatus: (status) => status >= 200 && status < 500
  });

  if (!response.data || !response.data.ok) {
    const description = response.data?.description || 'Telegram getFile failed';
    throw new Error(description);
  }

  const filePath = response.data.result?.file_path;
  if (!filePath) {
    throw new Error('Telegram did not return a file path');
  }

  return buildFileUrl(filePath, token);
}

module.exports = {
  uploadToTelegram,
  getFreshDownloadUrl
};
