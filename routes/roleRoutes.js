const express = require('express');
const router = express.Router();
const {
  getAllRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  getRoleByName,
  updatePermissions
} = require('../controllers/roleController');

// Get all roles
router.get('/', getAllRoles);

// Get role by ID
router.get('/:id', getRoleById);

// Get role by name
router.get('/name/:name', getRoleByName);

// Create new role
router.post('/', createRole);

// Update role
router.put('/:id', updateRole);
router.patch('/:id', updateRole);

// Update permissions
router.patch('/:id/permissions', updatePermissions);

// Delete role
router.delete('/:id', deleteRole);

module.exports = router;

