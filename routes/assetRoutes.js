const express = require('express');
const router = express.Router();
const {
  getAllAssets,
  getAssetById,
  getAssetByTag,
  createAsset,
  updateAsset,
  deleteAsset,
  assignAssetToUser,
  unassignAsset,
  updateAssetStatus,
  getAssetsByStatus,
  getAssetsByUser,
  getAssetsByDepartment,
  getAssetsExpiringWarranty
} = require('../controllers/assetController');

// Get all assets (with filters via query params)
router.get('/', getAllAssets);

// Get assets expiring warranty soon
router.get('/warranty/expiring', getAssetsExpiringWarranty);

// Get assets by status
router.get('/status/:status', getAssetsByStatus);

// Get assets assigned to user
router.get('/user/:userId', getAssetsByUser);

// Get assets assigned to department
router.get('/department/:departmentId', getAssetsByDepartment);

// Get asset by tag
router.get('/tag/:tag', getAssetByTag);

// Get asset by ID
router.get('/:id', getAssetById);

// Create new asset
router.post('/', createAsset);

// Update asset
router.put('/:id', updateAsset);
router.patch('/:id', updateAsset);

// Assign asset to user/department
router.patch('/:id/assign', assignAssetToUser);

// Unassign asset
router.patch('/:id/unassign', unassignAsset);

// Update asset status
router.patch('/:id/status', updateAssetStatus);

// Delete asset
router.delete('/:id', deleteAsset);

module.exports = router;

