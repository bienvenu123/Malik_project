const express = require('express');
const router = express.Router();
const {
  getAllLocations,
  getLocationById,
  getLocationByName,
  createLocation,
  updateLocation,
  deleteLocation,
  getChildLocations,
  getRootLocations,
  getLocationsByZoneType,
  getLocationsByBuilding,
  getLocationHierarchy,
  updateCoordinates
} = require('../controllers/locationController');

// Get all locations (with filters via query params)
router.get('/', getAllLocations);

// Get root locations (locations without parent)
router.get('/root', getRootLocations);

// Get locations by zone type
router.get('/zone/:zoneType', getLocationsByZoneType);

// Get locations by building
router.get('/building/:building', getLocationsByBuilding);

// Get location hierarchy
router.get('/:id/hierarchy', getLocationHierarchy);

// Get child locations
router.get('/:id/children', getChildLocations);

// Get location by name
router.get('/name/:name', getLocationByName);

// Get location by ID
router.get('/:id', getLocationById);

// Create new location
router.post('/', createLocation);

// Update location
router.put('/:id', updateLocation);
router.patch('/:id', updateLocation);

// Update coordinates
router.patch('/:id/coordinates', updateCoordinates);

// Delete location
router.delete('/:id', deleteLocation);

module.exports = router;

