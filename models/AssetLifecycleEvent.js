const mongoose = require('mongoose');

const assetLifecycleEventSchema = new mongoose.Schema({
  asset_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: true,
    index: true
  },
  event_type: {
    type: String,
    enum: ['acquisition', 'deployment', 'transfer', 'maintenance', 'upgrade', 'retirement', 'disposal'],
    required: true,
    index: true
  },
  event_date: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  performed_by_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  from_status: {
    type: String,
    trim: true,
    maxlength: 50
  },
  to_status: {
    type: String,
    trim: true,
    maxlength: 50
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  financial_impact: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.event_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for faster queries
assetLifecycleEventSchema.index({ asset_id: 1, event_date: -1 });
assetLifecycleEventSchema.index({ event_type: 1, event_date: -1 });
assetLifecycleEventSchema.index({ performed_by_user_id: 1, event_date: -1 });
assetLifecycleEventSchema.index({ event_date: -1 });

// Compound indexes for common queries
assetLifecycleEventSchema.index({ asset_id: 1, event_type: 1 });
assetLifecycleEventSchema.index({ event_type: 1, to_status: 1 });

const AssetLifecycleEvent = mongoose.model('AssetLifecycleEvent', assetLifecycleEventSchema);

module.exports = AssetLifecycleEvent;

