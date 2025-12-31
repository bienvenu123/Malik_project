const mongoose = require('mongoose');

const assetLocationHistorySchema = new mongoose.Schema({
  asset_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: true,
    index: true
  },
  from_location_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    default: null
  },
  to_location_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    required: true,
    index: true
  },
  moved_by_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  movement_type: {
    type: String,
    enum: ['manual', 'automatic', 'transfer'],
    default: 'manual',
    required: true
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  duration_at_location: {
    type: Number, // Duration in seconds or milliseconds
    min: 0,
    default: 0
  },
  rfid_reader_id: {
    type: String, // Can be RFID reader identifier or reference to RFID reader model
    trim: true,
    default: null
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 1000
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.history_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for faster queries
assetLocationHistorySchema.index({ asset_id: 1, timestamp: -1 });
assetLocationHistorySchema.index({ to_location_id: 1, timestamp: -1 });
assetLocationHistorySchema.index({ from_location_id: 1, timestamp: -1 });
assetLocationHistorySchema.index({ moved_by_user_id: 1, timestamp: -1 });
assetLocationHistorySchema.index({ movement_type: 1, timestamp: -1 });
assetLocationHistorySchema.index({ timestamp: -1 });

// Compound indexes for common queries
assetLocationHistorySchema.index({ asset_id: 1, to_location_id: 1 });
assetLocationHistorySchema.index({ asset_id: 1, from_location_id: 1 });

const AssetLocationHistory = mongoose.model('AssetLocationHistory', assetLocationHistorySchema);

module.exports = AssetLocationHistory;

