const mongoose = require('mongoose');

const securityAlertSchema = new mongoose.Schema({
  alert_type: {
    type: String,
    enum: ['theft_suspected', 'unauthorized_access', 'missing_asset', 'tamper_detected'],
    required: true,
    index: true
  },
  asset_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    default: null,
    index: true
  },
  location_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    default: null,
    index: true
  },
  detection_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AnomalyDetection',
    default: null
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
    required: true,
    index: true
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  triggered_at: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  acknowledged_at: {
    type: Date,
    default: null
  },
  acknowledged_by_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  status: {
    type: String,
    enum: ['new', 'acknowledged', 'investigating', 'resolved', 'false_alarm'],
    default: 'new',
    required: true,
    index: true
  },
  resolution_time: {
    type: Number, // Time in minutes from triggered_at to resolved_at
    default: null
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.alert_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Pre-save hook to calculate resolution_time
securityAlertSchema.pre('save', function(next) {
  if (this.status === 'resolved' && this.triggered_at && !this.resolution_time) {
    const resolvedAt = this.acknowledged_at || new Date();
    const diffMs = resolvedAt - this.triggered_at;
    this.resolution_time = Math.floor(diffMs / (1000 * 60)); // Convert to minutes
  }
  next();
});

// Indexes for faster queries
securityAlertSchema.index({ alert_type: 1, triggered_at: -1 });
securityAlertSchema.index({ severity: 1, triggered_at: -1 });
securityAlertSchema.index({ status: 1, triggered_at: -1 });
securityAlertSchema.index({ asset_id: 1, triggered_at: -1 });
securityAlertSchema.index({ location_id: 1, triggered_at: -1 });
securityAlertSchema.index({ detection_id: 1 });

// Compound indexes for common queries
securityAlertSchema.index({ status: 1, severity: 1 });
securityAlertSchema.index({ alert_type: 1, status: 1 });

const SecurityAlert = mongoose.model('SecurityAlert', securityAlertSchema);

module.exports = SecurityAlert;

