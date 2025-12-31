const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema({
  location_name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 200
  },
  building: {
    type: String,
    trim: true,
    maxlength: 100
  },
  floor: {
    type: String,
    trim: true,
    maxlength: 50
  },
  room_number: {
    type: String,
    trim: true,
    maxlength: 50
  },
  zone_type: {
    type: String,
    enum: ['restricted', 'public', 'secure'],
    default: 'public',
    required: true
  },
  parent_location_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    default: null
  },
  coordinates: {
    latitude: {
      type: Number,
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      min: -180,
      max: 180
    }
  },
  has_rfid_reader: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.location_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Index for faster queries
locationSchema.index({ location_name: 1 });
locationSchema.index({ parent_location_id: 1 });
locationSchema.index({ zone_type: 1 });
locationSchema.index({ building: 1 });
locationSchema.index({ 'coordinates.latitude': 1, 'coordinates.longitude': 1 });

// Compound index for common queries
locationSchema.index({ building: 1, floor: 1 });

const Location = mongoose.model('Location', locationSchema);

module.exports = Location;

