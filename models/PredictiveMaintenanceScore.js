const mongoose = require('mongoose');

const predictiveMaintenanceScoreSchema = new mongoose.Schema({
  asset_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: true,
    index: true
  },
  prediction_date: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  failure_probability: {
    type: Number,
    min: 0,
    max: 1,
    required: true,
    validate: {
      validator: function(v) {
        return v >= 0 && v <= 1;
      },
      message: 'Failure probability must be between 0 and 1'
    }
  },
  recommended_action: {
    type: String,
    trim: true,
    maxlength: 500
  },
  estimated_failure_date: {
    type: Date,
    default: null
  },
  confidence_level: {
    type: Number,
    min: 0,
    max: 1,
    default: 0.5,
    validate: {
      validator: function(v) {
        return v >= 0 && v <= 1;
      },
      message: 'Confidence level must be between 0 and 1'
    }
  },
  factors: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ai_model_version: {
    type: String,
    trim: true,
    maxlength: 50
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.prediction_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for faster queries
predictiveMaintenanceScoreSchema.index({ asset_id: 1, prediction_date: -1 });
predictiveMaintenanceScoreSchema.index({ failure_probability: -1 });
predictiveMaintenanceScoreSchema.index({ estimated_failure_date: 1 });
predictiveMaintenanceScoreSchema.index({ confidence_level: -1 });
predictiveMaintenanceScoreSchema.index({ prediction_date: -1 });

// Compound indexes for common queries
predictiveMaintenanceScoreSchema.index({ asset_id: 1, failure_probability: -1 });
predictiveMaintenanceScoreSchema.index({ failure_probability: 1, estimated_failure_date: 1 });

const PredictiveMaintenanceScore = mongoose.model('PredictiveMaintenanceScore', predictiveMaintenanceScoreSchema);

module.exports = PredictiveMaintenanceScore;

