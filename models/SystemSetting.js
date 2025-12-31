const mongoose = require('mongoose');

const systemSettingSchema = new mongoose.Schema({
  setting_key: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    validate: {
      validator: function(v) {
        // Allow alphanumeric, underscore, and dot characters
        return /^[a-z0-9_.]+$/.test(v);
      },
      message: 'Setting key must contain only lowercase letters, numbers, underscores, and dots'
    }
  },
  setting_value: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  setting_type: {
    type: String,
    enum: ['string', 'number', 'boolean', 'json'],
    required: true,
    default: 'string'
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  updated_by_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.setting_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Pre-save hook to validate and convert setting_value based on setting_type
systemSettingSchema.pre('save', function(next) {
  if (this.setting_type === 'number') {
    const numValue = parseFloat(this.setting_value);
    if (isNaN(numValue)) {
      return next(new Error('Setting value must be a valid number'));
    }
    this.setting_value = numValue;
  } else if (this.setting_type === 'boolean') {
    if (typeof this.setting_value === 'string') {
      this.setting_value = this.setting_value.toLowerCase() === 'true';
    } else {
      this.setting_value = Boolean(this.setting_value);
    }
  } else if (this.setting_type === 'json') {
    if (typeof this.setting_value === 'string') {
      try {
        this.setting_value = JSON.parse(this.setting_value);
      } catch (e) {
        return next(new Error('Setting value must be valid JSON'));
      }
    }
  } else if (this.setting_type === 'string') {
    this.setting_value = String(this.setting_value);
  }
  next();
});

// Index for faster queries (setting_key already indexed via unique: true)
systemSettingSchema.index({ setting_type: 1 });
systemSettingSchema.index({ updated_by_user_id: 1 });

const SystemSetting = mongoose.model('SystemSetting', systemSettingSchema);

module.exports = SystemSetting;

