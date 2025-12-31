const Department = require('../models/Department');

// Get all departments
const getAllDepartments = async (req, res) => {
  try {
    const departments = await Department.find()
      .populate('location_id', 'name address city')
      .populate('manager_id', 'full_name email username')
      .sort({ created_at: -1 });
    
    res.status(200).json({
      success: true,
      count: departments.length,
      data: departments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching departments',
      error: error.message
    });
  }
};

// Get department by ID
const getDepartmentById = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id)
      .populate('location_id', 'name address city')
      .populate('manager_id', 'full_name email username');
    
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: department
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching department',
      error: error.message
    });
  }
};

// Create new department
const createDepartment = async (req, res) => {
  try {
    const {
      department_name,
      location_id,
      manager_id,
      budget_allocation
    } = req.body;

    // Check if department already exists
    const existingDepartment = await Department.findOne({ department_name });

    if (existingDepartment) {
      return res.status(400).json({
        success: false,
        message: 'Department with this name already exists'
      });
    }

    const department = new Department({
      department_name,
      location_id,
      manager_id,
      budget_allocation
    });

    const savedDepartment = await department.save();
    const populatedDepartment = await Department.findById(savedDepartment._id)
      .populate('location_id', 'name address city')
      .populate('manager_id', 'full_name email username');
    
    res.status(201).json({
      success: true,
      message: 'Department created successfully',
      data: populatedDepartment
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating department',
      error: error.message
    });
  }
};

// Update department
const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const department = await Department.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('location_id', 'name address city')
      .populate('manager_id', 'full_name email username');

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Department updated successfully',
      data: department
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating department',
      error: error.message
    });
  }
};

// Delete department
const deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findByIdAndDelete(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Department deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting department',
      error: error.message
    });
  }
};

// Get departments by location
const getDepartmentsByLocation = async (req, res) => {
  try {
    const departments = await Department.find({ location_id: req.params.locationId })
      .populate('location_id', 'name address city')
      .populate('manager_id', 'full_name email username');
    
    res.status(200).json({
      success: true,
      count: departments.length,
      data: departments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching departments by location',
      error: error.message
    });
  }
};

// Get departments by manager
const getDepartmentsByManager = async (req, res) => {
  try {
    const departments = await Department.find({ manager_id: req.params.managerId })
      .populate('location_id', 'name address city')
      .populate('manager_id', 'full_name email username');
    
    res.status(200).json({
      success: true,
      count: departments.length,
      data: departments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching departments by manager',
      error: error.message
    });
  }
};

// Get department by name
const getDepartmentByName = async (req, res) => {
  try {
    const department = await Department.findOne({ department_name: req.params.name })
      .populate('location_id', 'name address city')
      .populate('manager_id', 'full_name email username');
    
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: department
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching department',
      error: error.message
    });
  }
};

// Update budget allocation
const updateBudgetAllocation = async (req, res) => {
  try {
    const { id } = req.params;
    const { budget_allocation } = req.body;

    if (budget_allocation === undefined || budget_allocation < 0) {
      return res.status(400).json({
        success: false,
        message: 'Budget allocation must be a positive number'
      });
    }

    const department = await Department.findByIdAndUpdate(
      id,
      { $set: { budget_allocation } },
      { new: true, runValidators: true }
    )
      .populate('location_id', 'name address city')
      .populate('manager_id', 'full_name email username');

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Budget allocation updated successfully',
      data: department
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating budget allocation',
      error: error.message
    });
  }
};

module.exports = {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentsByLocation,
  getDepartmentsByManager,
  getDepartmentByName,
  updateBudgetAllocation
};

