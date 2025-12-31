const mongoose = require('mongoose');

const maintenanceHistorySchema = new mongoose.Schema({
  asset_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: true,
    index: true
  },
  schedule_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MaintenanceSchedule',
    default: null
  },
  maintenance_type: {
    type: String,
    enum: ['routine', 'repair', 'inspection', 'upgrade'],
    required: true,
    index: true
  },
  performed_by_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  maintenance_date: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  cost: {
    type: Number,
    min: 0,
    default: 0,
    required: true
  },
  downtime_hours: {
    type: Number,
    min: 0,
    default: 0
  },
  parts_replaced: {
    type: mongoose.Schema.Types.Mixed,
    default: []
  },
  outcome: {
    type: String,
    enum: ['success', 'partial', 'failed'],
    default: 'success',
    required: true,
    index: true
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 2000
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.maintenance_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for faster queries
maintenanceHistorySchema.index({ asset_id: 1, maintenance_date: -1 });
maintenanceHistorySchema.index({ schedule_id: 1 });
maintenanceHistorySchema.index({ performed_by_user_id: 1, maintenance_date: -1 });
maintenanceHistorySchema.index({ maintenance_type: 1, maintenance_date: -1 });
maintenanceHistorySchema.index({ outcome: 1, maintenance_date: -1 });
maintenanceHistorySchema.index({ maintenance_date: -1 });

// Compound indexes for common queries
maintenanceHistorySchema.index({ asset_id: 1, outcome: 1 });
maintenanceHistorySchema.index({ maintenance_type: 1, outcome: 1 });

const MaintenanceHistory = mongoose.model('MaintenanceHistory', maintenanceHistorySchema);

module.exports = MaintenanceHistory;

