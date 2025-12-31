const mongoose = require('mongoose');

const anomalyDetectionSchema = new mongoose.Schema({
  asset_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: true,
    index: true
  },
  detection_type: {
    type: String,
    enum: ['unauthorized_movement', 'unusual_time', 'restricted_zone', 'rapid_movement', 'pattern_anomaly'],
    required: true,
    index: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
    required: true,
    index: true
  },
  confidence_score: {
    type: Number,
    min: 0,
    max: 1,
    required: true,
    validate: {
      validator: function(v) {
        return v >= 0 && v <= 1;
      },
      message: 'Confidence score must be between 0 and 1'
    }
  },
  detected_at: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  location_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    required: true,
    index: true
  },
  expected_location_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    default: null,
    index: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  ai_model_version: {
    type: String,
    trim: true,
    maxlength: 50
  },
  is_false_positive: {
    type: Boolean,
    default: false,
    index: true
  },
  resolved_at: {
    type: Date,
    default: null
  },
  resolved_by_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  resolution_notes: {
    type: String,
    trim: true,
    maxlength: 2000
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.detection_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for faster queries
anomalyDetectionSchema.index({ asset_id: 1, detected_at: -1 });
anomalyDetectionSchema.index({ detection_type: 1, detected_at: -1 });
anomalyDetectionSchema.index({ severity: 1, detected_at: -1 });
anomalyDetectionSchema.index({ location_id: 1, detected_at: -1 });
anomalyDetectionSchema.index({ is_false_positive: 1, detected_at: -1 });
anomalyDetectionSchema.index({ resolved_at: 1 });
anomalyDetectionSchema.index({ confidence_score: -1 });

// Compound indexes for common queries
anomalyDetectionSchema.index({ asset_id: 1, is_false_positive: 1 });
anomalyDetectionSchema.index({ severity: 1, is_false_positive: 1 });
anomalyDetectionSchema.index({ detection_type: 1, severity: 1 });

const AnomalyDetection = mongoose.model('AnomalyDetection', anomalyDetectionSchema);

module.exports = AnomalyDetection;

