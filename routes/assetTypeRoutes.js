const express = require('express');
const router = express.Router();
const {
  getAllAssetTypes,
  getAssetTypeById,
  getAssetTypeByName,
  createAssetType,
  updateAssetType,
  deleteAssetType,
  getAssetTypesRequiringMaintenance,
  updateDefaultDepreciationRate
} = require('../controllers/assetTypeController');

// Get all asset types
router.get('/', getAllAssetTypes);

// Get asset types requiring maintenance
router.get('/maintenance/required', getAssetTypesRequiringMaintenance);

// Get asset type by name
router.get('/name/:name', getAssetTypeByName);

// Get asset type by ID
router.get('/:id', getAssetTypeById);

// Create new asset type
router.post('/', createAssetType);

// Update asset type
router.put('/:id', updateAssetType);
router.patch('/:id', updateAssetType);

// Update default depreciation rate
router.patch('/:id/depreciation-rate', updateDefaultDepreciationRate);

// Delete asset type
router.delete('/:id', deleteAssetType);

module.exports = router;

