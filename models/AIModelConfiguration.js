const mongoose = require('mongoose');

const aiModelConfigurationSchema = new mongoose.Schema({
  model_name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
    index: true
  },
  model_version: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50,
    index: true
  },
  model_type: {
    type: String,
    enum: ['anomaly_detection', 'predictive_maintenance', 'optimization'],
    required: true,
    index: true
  },
  parameters: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  accuracy_metrics: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  deployed_at: {
    type: Date,
    default: null,
    index: true
  },
  is_active: {
    type: Boolean,
    default: false,
    required: true,
    index: true
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.config_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Pre-save hook to set deployed_at when is_active is set to true
aiModelConfigurationSchema.pre('save', function(next) {
  if (this.is_active && !this.deployed_at) {
    this.deployed_at = new Date();
  }
  next();
});

// Compound unique index to ensure unique model_name + model_version combination
aiModelConfigurationSchema.index({ model_name: 1, model_version: 1 }, { unique: true });

// Indexes for faster queries
aiModelConfigurationSchema.index({ model_type: 1, is_active: 1 });
aiModelConfigurationSchema.index({ is_active: 1, deployed_at: -1 });

const AIModelConfiguration = mongoose.model('AIModelConfiguration', aiModelConfigurationSchema);

module.exports = AIModelConfiguration;

