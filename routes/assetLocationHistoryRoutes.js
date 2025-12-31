const express = require('express');
const router = express.Router();
const {
  getAllLocationHistory,
  getLocationHistoryById,
  createLocationHistory,
  updateLocationHistory,
  deleteLocationHistory,
  getAssetLocationHistory,
  getAssetCurrentLocation,
  getMovementsByLocation,
  getMovementsByUser,
  getMovementsByType,
  getRecentMovements
} = require('../controllers/assetLocationHistoryController');

// Get all location history (with filters via query params)
router.get('/', getAllLocationHistory);

// Get recent movements
router.get('/recent', getRecentMovements);

// Get movements by type
router.get('/type/:movement_type', getMovementsByType);

// Get movements by location
router.get('/location/:location_id', getMovementsByLocation);

// Get movements by user
router.get('/user/:user_id', getMovementsByUser);

// Get location history for a specific asset
router.get('/asset/:asset_id', getAssetLocationHistory);

// Get current location of an asset
router.get('/asset/:asset_id/current', getAssetCurrentLocation);

// Get location history by ID
router.get('/:id', getLocationHistoryById);

// Create new location history record
router.post('/', createLocationHistory);

// Update location history record
router.put('/:id', updateLocationHistory);
router.patch('/:id', updateLocationHistory);

// Delete location history record
router.delete('/:id', deleteLocationHistory);

module.exports = router;

