const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    file_id: { type: String, required: true, index: true },
    file_unique_id: { type: String, required: true, index: true },
    original_name: { type: String, required: true, trim: true },
    mime_type: { type: String, default: '' },
    size: { type: Number, required: true },
    type: { type: String, enum: ['photo', 'video', 'document'], required: true, index: true },
    tags: [{ type: String, trim: true, index: true }],
    description: { type: String, default: '', trim: true },
    telegram_message_id: { type: Number, required: true },
    thumbnail_file_id: { type: String, default: '' },
    
    // New fields for groups and access control
    uploaded_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    group_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true
    },
    album_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Album',
      default: null,
      index: true
    },
    is_favourite: {
      type: Boolean,
      default: false,
      index: true
    },
    
    // Shareable link fields
    share_token: {
      type: String,
      default: null,
      index: true,
      sparse: true
    },
    share_expires_at: {
      type: Date,
      default: null
    },
    
    // Video metadata
    duration: {
      type: Number,
      default: null
    },
    width: {
      type: Number,
      default: null
    },
    height: {
      type: Number,
      default: null
    },
    
    created_at: { type: Date, default: Date.now, index: true }
  },
  {
    versionKey: false
  }
);

fileSchema.index({ original_name: 'text', description: 'text', tags: 'text' });
fileSchema.index({ group_id: 1, created_at: -1 });
fileSchema.index({ uploaded_by: 1, created_at: -1 });

module.exports = mongoose.model('File', fileSchema);
