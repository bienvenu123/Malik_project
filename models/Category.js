const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  asset_type_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AssetType',
    required: true
  },
  category_name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  maintenance_frequency_days: {
    type: Number,
    min: 0,
    default: 0,
    validate: {
      validator: function(value) {
        return value >= 0;
      },
      message: 'Maintenance frequency days must be a positive number'
    }
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.category_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Compound index to ensure unique category_name per asset_type
categorySchema.index({ asset_type_id: 1, category_name: 1 }, { unique: true });

// Index for faster queries
categorySchema.index({ asset_type_id: 1 });
categorySchema.index({ category_name: 1 });

const Category = mongoose.model('Category', categorySchema);

module.exports = Category;

