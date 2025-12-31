const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  updateLastLogin,
  getUsersByRole,
  getUsersByDepartment
} = require('../controllers/userController');

// Get all users
router.get('/', getAllUsers);

// Get user by ID
router.get('/:id', getUserById);

// Create new user
router.post('/', createUser);

// Update user
router.put('/:id', updateUser);
router.patch('/:id', updateUser);

// Delete user
router.delete('/:id', deleteUser);

// Update last login
router.patch('/:id/last-login', updateLastLogin);

// Get users by role
router.get('/role/:roleId', getUsersByRole);

// Get users by department
router.get('/department/:departmentId', getUsersByDepartment);

module.exports = router;

