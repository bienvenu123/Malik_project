const express = require('express');
const router = express.Router();
const {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentsByLocation,
  getDepartmentsByManager,
  getDepartmentByName,
  updateBudgetAllocation
} = require('../controllers/departmentController');

// Get all departments
router.get('/', getAllDepartments);

// Get department by ID
router.get('/:id', getDepartmentById);

// Get department by name
router.get('/name/:name', getDepartmentByName);

// Get departments by location
router.get('/location/:locationId', getDepartmentsByLocation);

// Get departments by manager
router.get('/manager/:managerId', getDepartmentsByManager);

// Create new department
router.post('/', createDepartment);

// Update department
router.put('/:id', updateDepartment);
router.patch('/:id', updateDepartment);

// Update budget allocation
router.patch('/:id/budget', updateBudgetAllocation);

// Delete department
router.delete('/:id', deleteDepartment);

module.exports = router;

