const express = require('express');
const router = express.Router();
const {
  getAllCategories,
  getCategoryById,
  getCategoryByName,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoriesByAssetType,
  updateMaintenanceFrequency
} = require('../controllers/categoryController');

// Get all categories (optionally filtered by asset_type_id query param)
router.get('/', getAllCategories);

// Get categories by asset type
router.get('/asset-type/:assetTypeId', getCategoriesByAssetType);

// Get category by name
router.get('/name/:name', getCategoryByName);

// Get category by ID
router.get('/:id', getCategoryById);

// Create new category
router.post('/', createCategory);

// Update category
router.put('/:id', updateCategory);
router.patch('/:id', updateCategory);

// Update maintenance frequency
router.patch('/:id/maintenance-frequency', updateMaintenanceFrequency);

// Delete category
router.delete('/:id', deleteCategory);

module.exports = router;

