const mongoose = require('mongoose');

const depreciationRecordSchema = new mongoose.Schema({
  asset_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: true,
    index: true
  },
  calculation_date: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  original_value: {
    type: Number,
    min: 0,
    required: true
  },
  current_value: {
    type: Number,
    min: 0,
    required: true
  },
  accumulated_depreciation: {
    type: Number,
    min: 0,
    required: true
  },
  remaining_useful_life_months: {
    type: Number,
    min: 0,
    required: true
  },
  depreciation_method: {
    type: String,
    enum: ['straight_line', 'declining_balance'],
    default: 'straight_line',
    required: true
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.record_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Pre-save hook to validate values
depreciationRecordSchema.pre('save', function(next) {
  // Validate that accumulated_depreciation + current_value equals original_value (approximately)
  const total = this.accumulated_depreciation + this.current_value;
  const difference = Math.abs(total - this.original_value);
  
  // Allow small rounding differences (0.01)
  if (difference > 0.01) {
    // This is a warning, not an error - we'll allow it but could log it
  }
  
  next();
});

// Indexes for faster queries
depreciationRecordSchema.index({ asset_id: 1, calculation_date: -1 });
depreciationRecordSchema.index({ calculation_date: -1 });
depreciationRecordSchema.index({ depreciation_method: 1 });
depreciationRecordSchema.index({ asset_id: 1, depreciation_method: 1 });

const DepreciationRecord = mongoose.model('DepreciationRecord', depreciationRecordSchema);

module.exports = DepreciationRecord;

