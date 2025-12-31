const mongoose = require('mongoose');

const maintenanceScheduleSchema = new mongoose.Schema({
  asset_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: true,
    index: true
  },
  maintenance_type: {
    type: String,
    enum: ['routine', 'repair', 'inspection', 'upgrade'],
    required: true,
    index: true
  },
  scheduled_date: {
    type: Date,
    required: true
  },
  frequency_days: {
    type: Number,
    min: 0,
    default: 0 // 0 means one-time maintenance, >0 means recurring
  },
  last_maintenance_date: {
    type: Date,
    default: null
  },
  next_maintenance_date: {
    type: Date,
    default: null
  },
  assigned_to_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'overdue'],
    default: 'pending',
    required: true,
    index: true
  },
  estimated_cost: {
    type: Number,
    min: 0,
    default: 0
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.schedule_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Pre-save hook to calculate next_maintenance_date
maintenanceScheduleSchema.pre('save', function(next) {
  if (this.frequency_days > 0) {
    const baseDate = this.last_maintenance_date || this.scheduled_date;
    if (baseDate) {
      const nextDate = new Date(baseDate);
      nextDate.setDate(nextDate.getDate() + this.frequency_days);
      this.next_maintenance_date = nextDate;
    }
  } else {
    // One-time maintenance, next_maintenance_date is null
    this.next_maintenance_date = null;
  }

  // Auto-update status to overdue if scheduled_date has passed and status is pending
  if (this.status === 'pending' && this.scheduled_date < new Date()) {
    this.status = 'overdue';
  }

  next();
});

// Indexes for faster queries
maintenanceScheduleSchema.index({ asset_id: 1, status: 1 });
maintenanceScheduleSchema.index({ assigned_to_user_id: 1, status: 1 });
maintenanceScheduleSchema.index({ scheduled_date: 1 });
maintenanceScheduleSchema.index({ next_maintenance_date: 1 });
maintenanceScheduleSchema.index({ priority: 1, status: 1 });
maintenanceScheduleSchema.index({ maintenance_type: 1, status: 1 });

// Compound indexes for common queries
maintenanceScheduleSchema.index({ status: 1, scheduled_date: 1 });
maintenanceScheduleSchema.index({ asset_id: 1, maintenance_type: 1 });

const MaintenanceSchedule = mongoose.model('MaintenanceSchedule', maintenanceScheduleSchema);

module.exports = MaintenanceSchedule;

