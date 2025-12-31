const mongoose = require('mongoose');

const approvalWorkflowSchema = new mongoose.Schema({
  request_type: {
    type: String,
    enum: ['transfer', 'disposal', 'high_value_purchase'],
    required: true,
    index: true
  },
  asset_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    default: null,
    index: true
  },
  requested_by_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  approver_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending',
    required: true,
    index: true
  },
  request_details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  requested_at: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  responded_at: {
    type: Date,
    default: null
  },
  comments: {
    type: String,
    trim: true,
    maxlength: 2000
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.workflow_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Pre-save hook to set responded_at when status changes from pending
approvalWorkflowSchema.pre('save', function(next) {
  if (this.status !== 'pending' && !this.responded_at) {
    this.responded_at = new Date();
  }
  next();
});

// Indexes for faster queries
approvalWorkflowSchema.index({ requested_by_user_id: 1, status: 1, requested_at: -1 });
approvalWorkflowSchema.index({ approver_user_id: 1, status: 1, requested_at: -1 });
approvalWorkflowSchema.index({ asset_id: 1, status: 1 });
approvalWorkflowSchema.index({ request_type: 1, status: 1 });
approvalWorkflowSchema.index({ status: 1, requested_at: -1 });
approvalWorkflowSchema.index({ requested_at: -1 });

const ApprovalWorkflow = mongoose.model('ApprovalWorkflow', approvalWorkflowSchema);

module.exports = ApprovalWorkflow;

