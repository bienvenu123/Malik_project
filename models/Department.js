const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  department_name: {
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
  manager_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  budget_allocation: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: function(value) {
        return value >= 0;
      },
      message: 'Budget allocation must be a positive number'
    }
  }
}, {
  timestamps: true, // This automatically adds created_at and updated_at
  toJSON: {
    transform: function(doc, ret) {
      ret.department_id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Index for faster queries (department_name already indexed via unique: true)
departmentSchema.index({ location_id: 1 });
departmentSchema.index({ manager_id: 1 });

const Department = mongoose.model('Department', departmentSchema);

module.exports = Department;

