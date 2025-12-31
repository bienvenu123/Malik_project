const mongoose = require('mongoose');

const assetUtilizationMetricSchema = new mongoose.Schema({
  asset_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: true,
    index: true
  },
  date: {
    type: Date,
    required: true,
    index: true
  },
  usage_hours: {
    type: Number,
    min: 0,
    default: 0,
    required: true
  },
  idle_hours: {
    type: Number,
    min: 0,
    default: 0,
    required: true
  },
  utilization_rate: {
    type: Number,
    min: 0,
    max: 100,
    default: 0,
    validate: {
      validator: function(v) {
        return v >= 0 && v <= 100;
      },
      message: 'Utilization rate must be between 0 and 100'
    }
  },
  location_changes_count: {
    type: Number,
    min: 0,
    default: 0
  },
  assigned_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  department_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true,
    index: true
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.metric_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Pre-save hook to calculate utilization_rate if not provided
assetUtilizationMetricSchema.pre('save', function(next) {
  const totalHours = this.usage_hours + this.idle_hours;
  if (totalHours > 0 && !this.utilization_rate) {
    this.utilization_rate = (this.usage_hours / totalHours) * 100;
  }
  next();
});

// Compound unique index to ensure one metric per asset per date
assetUtilizationMetricSchema.index({ asset_id: 1, date: 1 }, { unique: true });

// Indexes for faster queries
assetUtilizationMetricSchema.index({ asset_id: 1, date: -1 });
assetUtilizationMetricSchema.index({ date: -1 });
assetUtilizationMetricSchema.index({ department_id: 1, date: -1 });
assetUtilizationMetricSchema.index({ assigned_user_id: 1, date: -1 });
assetUtilizationMetricSchema.index({ utilization_rate: -1 });

// Compound indexes for common queries
assetUtilizationMetricSchema.index({ asset_id: 1, utilization_rate: -1 });
assetUtilizationMetricSchema.index({ department_id: 1, utilization_rate: -1 });

const AssetUtilizationMetric = mongoose.model('AssetUtilizationMetric', assetUtilizationMetricSchema);

module.exports = AssetUtilizationMetric;

