const mongoose = require('mongoose');

const accessLogSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  action_type: {
    type: String,
    enum: ['view', 'create', 'update', 'delete', 'transfer', 'approve', 'export'],
    required: true,
    index: true
  },
  resource_type: {
    type: String,
    enum: ['asset', 'user', 'report', 'configuration'],
    required: true,
    index: true
  },
  resource_id: {
    type: String,
    trim: true,
    index: true
  },
  ip_address: {
    type: String,
    trim: true,
    index: true
  },
  user_agent: {
    type: String,
    trim: true,
    maxlength: 500
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  success: {
    type: Boolean,
    required: true,
    default: true,
    index: true
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.log_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for faster queries
accessLogSchema.index({ user_id: 1, timestamp: -1 });
accessLogSchema.index({ action_type: 1, timestamp: -1 });
accessLogSchema.index({ resource_type: 1, resource_id: 1 });
accessLogSchema.index({ resource_type: 1, timestamp: -1 });
accessLogSchema.index({ success: 1, timestamp: -1 });
accessLogSchema.index({ ip_address: 1, timestamp: -1 });
accessLogSchema.index({ timestamp: -1 });

// Compound indexes for common queries
accessLogSchema.index({ user_id: 1, action_type: 1, timestamp: -1 });
accessLogSchema.index({ resource_type: 1, resource_id: 1, timestamp: -1 });
accessLogSchema.index({ success: 1, action_type: 1 });

const AccessLog = mongoose.model('AccessLog', accessLogSchema);

module.exports = AccessLog;

