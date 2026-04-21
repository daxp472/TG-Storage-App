const mongoose = require('mongoose');

/**
 * Group Schema
 * Represents a group (Friends, Family, etc.) with its own Telegram channel
 * and associated files. Each group can have multiple members.
 */
const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      example: 'Friends'
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    telegram_channel_id: {
      type: String,
      required: true,
      index: true,
      example: '-1001234567890'
    },
    telegram_bot_token: {
      type: String,
      required: true
    },
    cover_image_url: {
      type: String,
      default: null
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    created_at: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    versionKey: false
  }
);

module.exports = mongoose.model('Group', groupSchema);
