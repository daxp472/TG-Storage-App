const mongoose = require('mongoose');

/**
 * Album Schema
 * Represents a collection of files within a group (e.g., "Vacation 2024")
 * Files can be associated with an album via their album_id field.
 */
const albumSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    group_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true
    },
    cover_file_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'File',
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
    },
    file_count: {
      type: Number,
      default: 0
    }
  },
  {
    versionKey: false
  }
);

albumSchema.index({ group_id: 1, created_at: -1 });

module.exports = mongoose.model('Album', albumSchema);
