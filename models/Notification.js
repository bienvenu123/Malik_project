const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  notification_type: {
    type: String,
    enum: ['maintenance_due', 'alert', 'approval_request', 'system_update'],
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  related_resource_type: {
    type: String,
    trim: true,
    maxlength: 50
  },
  related_resource_id: {
    type: String,
    trim: true,
    index: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
    required: true,
    index: true
  },
  is_read: {
    type: Boolean,
    default: false,
    required: true,
    index: true
  },
  sent_at: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  read_at: {
    type: Date,
    default: null
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.notification_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Pre-save hook to set read_at when is_read is set to true
notificationSchema.pre('save', function(next) {
  if (this.is_read && !this.read_at) {
    this.read_at = new Date();
  } else if (!this.is_read && this.read_at) {
    this.read_at = null;
  }
  next();
});

// Indexes for faster queries
notificationSchema.index({ user_id: 1, is_read: 1, sent_at: -1 });
notificationSchema.index({ user_id: 1, sent_at: -1 });
notificationSchema.index({ notification_type: 1, sent_at: -1 });
notificationSchema.index({ priority: 1, sent_at: -1 });
notificationSchema.index({ is_read: 1, sent_at: -1 });

// Compound indexes for common queries
notificationSchema.index({ user_id: 1, notification_type: 1, is_read: 1 });
notificationSchema.index({ user_id: 1, priority: 1, is_read: 1 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;

