const mongoose = require('mongoose');

const rfidReaderSchema = new mongoose.Schema({
  reader_name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 2,
    maxlength: 100
  },
  location_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    required: true
  },
  ip_address: {
    type: String,
    required: true,
    trim: true,
    validate: {
      validator: function(v) {
        // Basic IPv4 validation
        return /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/.test(v) ||
               /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/.test(v); // IPv6 basic validation
      },
      message: 'Please enter a valid IP address'
    }
  },
  mac_address: {
    type: String,
    trim: true,
    uppercase: true,
    validate: {
      validator: function(v) {
        if (!v) return true; // Optional field
        // MAC address validation (format: XX:XX:XX:XX:XX:XX or XX-XX-XX-XX-XX-XX)
        return /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/.test(v);
      },
      message: 'Please enter a valid MAC address (format: XX:XX:XX:XX:XX:XX)'
    }
  },
  status: {
    type: String,
    enum: ['online', 'offline', 'maintenance'],
    default: 'offline',
    required: true
  },
  last_heartbeat: {
    type: Date,
    default: null
  },
  firmware_version: {
    type: String,
    trim: true,
    maxlength: 50
  },
  installation_date: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.reader_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for faster queries (reader_name already indexed via unique: true)
rfidReaderSchema.index({ location_id: 1 });
rfidReaderSchema.index({ ip_address: 1 }, { unique: true });
rfidReaderSchema.index({ status: 1 });
rfidReaderSchema.index({ last_heartbeat: 1 });

// Compound index for common queries
rfidReaderSchema.index({ location_id: 1, status: 1 });

const RFIDReader = mongoose.model('RFIDReader', rfidReaderSchema);

module.exports = RFIDReader;

