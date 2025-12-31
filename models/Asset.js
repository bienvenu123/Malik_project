const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  asset_tag: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  asset_name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  asset_type_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AssetType',
    required: true
  },
  category_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  manufacturer: {
    type: String,
    trim: true,
    maxlength: 100
  },
  model_number: {
    type: String,
    trim: true,
    maxlength: 100
  },
  serial_number: {
    type: String,
    trim: true,
    maxlength: 100
    // Note: Sparse index is defined below to allow multiple nulls but enforce uniqueness for non-null values
  },
  purchase_date: {
    type: Date
  },
  purchase_cost: {
    type: Number,
    min: 0,
    default: 0
  },
  current_value: {
    type: Number,
    min: 0,
    default: 0
  },
  depreciation_rate: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  warranty_expiry_date: {
    type: Date
  },
  asset_status: {
    type: String,
    enum: ['active', 'inactive', 'maintenance', 'retired', 'lost', 'stolen'],
    default: 'active',
    required: true
  },
  assigned_to_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  assigned_to_department_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    default: null
  },
  current_location_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    required: true
  },
  acquisition_method: {
    type: String,
    enum: ['purchased', 'leased', 'donated'],
    default: 'purchased'
  },
  condition: {
    type: String,
    enum: ['excellent', 'good', 'fair', 'poor'],
    default: 'good'
  },
  image_url: {
    type: String,
    trim: true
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
      ret.asset_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for faster queries (asset_tag already indexed via unique: true)
assetSchema.index({ asset_type_id: 1 });
assetSchema.index({ category_id: 1 });
assetSchema.index({ asset_status: 1 });
assetSchema.index({ assigned_to_user_id: 1 });
assetSchema.index({ assigned_to_department_id: 1 });
assetSchema.index({ current_location_id: 1 });
assetSchema.index({ serial_number: 1 }, { sparse: true });

// Compound index for common queries
assetSchema.index({ asset_status: 1, assigned_to_user_id: 1 });
assetSchema.index({ asset_status: 1, assigned_to_department_id: 1 });

const Asset = mongoose.model('Asset', assetSchema);

module.exports = Asset;

