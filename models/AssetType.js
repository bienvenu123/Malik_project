const mongoose = require('mongoose');

const assetTypeSchema = new mongoose.Schema({
  type_name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 2,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  requires_maintenance: {
    type: Boolean,
    default: false
  },
  default_depreciation_rate: {
    type: Number,
    min: 0,
    max: 100,
    default: 0,
    validate: {
      validator: function(value) {
        return value >= 0 && value <= 100;
      },
      message: 'Default depreciation rate must be between 0 and 100'
    }
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.asset_type_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Index for faster queries (type_name already indexed via unique: true)

const AssetType = mongoose.model('AssetType', assetTypeSchema);

module.exports = AssetType;

