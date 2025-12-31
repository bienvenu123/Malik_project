const Location = require('../models/Location');

// Get all locations
const getAllLocations = async (req, res) => {
  try {
    const {
      zone_type,
      building,
      has_rfid_reader,
      parent_location_id,
      page = 1,
      limit = 10,
      sort = '-created_at'
    } = req.query;

    const query = {};

    // Build query filters
    if (zone_type) query.zone_type = zone_type;
    if (building) query.building = building;
    if (has_rfid_reader !== undefined) query.has_rfid_reader = has_rfid_reader === 'true';
    if (parent_location_id) query.parent_location_id = parent_location_id;
    // If parent_location_id is explicitly null, get root locations
    if (req.query.root === 'true') query.parent_location_id = null;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const locations = await Location.find(query)
      .populate('parent_location_id', 'location_name building floor room_number')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Location.countDocuments(query);

    res.status(200).json({
      success: true,
      count: locations.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: locations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching locations',
      error: error.message
    });
  }
};

// Get location by ID
const getLocationById = async (req, res) => {
  try {
    const location = await Location.findById(req.params.id)
      .populate('parent_location_id', 'location_name building floor room_number zone_type');
    
    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'Location not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: location
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching location',
      error: error.message
    });
  }
};

// Get location by name
const getLocationByName = async (req, res) => {
  try {
    const location = await Location.findOne({ location_name: req.params.name })
      .populate('parent_location_id', 'location_name building floor room_number');
    
    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'Location not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: location
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching location',
      error: error.message
    });
  }
};

// Create new location
const createLocation = async (req, res) => {
  try {
    const locationData = req.body;

    // Validate coordinates if provided
    if (locationData.coordinates) {
      if (locationData.coordinates.latitude !== undefined && 
          (locationData.coordinates.latitude < -90 || locationData.coordinates.latitude > 90)) {
        return res.status(400).json({
          success: false,
          message: 'Latitude must be between -90 and 90'
        });
      }
      if (locationData.coordinates.longitude !== undefined && 
          (locationData.coordinates.longitude < -180 || locationData.coordinates.longitude > 180)) {
        return res.status(400).json({
          success: false,
          message: 'Longitude must be between -180 and 180'
        });
      }
    }

    // Validate parent_location_id if provided
    if (locationData.parent_location_id) {
      const parentLocation = await Location.findById(locationData.parent_location_id);
      if (!parentLocation) {
        return res.status(400).json({
          success: false,
          message: 'Parent location not found'
        });
      }
    }

    const location = new Location(locationData);
    const savedLocation = await location.save();
    
    const populatedLocation = await Location.findById(savedLocation._id)
      .populate('parent_location_id', 'location_name building floor room_number');

    res.status(201).json({
      success: true,
      message: 'Location created successfully',
      data: populatedLocation
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating location',
      error: error.message
    });
  }
};

// Update location
const updateLocation = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Validate coordinates if provided
    if (updateData.coordinates) {
      if (updateData.coordinates.latitude !== undefined && 
          (updateData.coordinates.latitude < -90 || updateData.coordinates.latitude > 90)) {
        return res.status(400).json({
          success: false,
          message: 'Latitude must be between -90 and 90'
        });
      }
      if (updateData.coordinates.longitude !== undefined && 
          (updateData.coordinates.longitude < -180 || updateData.coordinates.longitude > 180)) {
        return res.status(400).json({
          success: false,
          message: 'Longitude must be between -180 and 180'
        });
      }
    }

    // Prevent circular reference (location cannot be its own parent)
    if (updateData.parent_location_id && updateData.parent_location_id === id) {
      return res.status(400).json({
        success: false,
        message: 'Location cannot be its own parent'
      });
    }

    // Validate parent_location_id if provided
    if (updateData.parent_location_id) {
      const parentLocation = await Location.findById(updateData.parent_location_id);
      if (!parentLocation) {
        return res.status(400).json({
          success: false,
          message: 'Parent location not found'
        });
      }

      // Check for circular references in the hierarchy
      let currentParent = parentLocation;
      let depth = 0;
      while (currentParent && depth < 100) { // Prevent infinite loops
        if (currentParent._id.toString() === id) {
          return res.status(400).json({
            success: false,
            message: 'Circular reference detected: cannot set parent that would create a loop'
          });
        }
        if (currentParent.parent_location_id) {
          currentParent = await Location.findById(currentParent.parent_location_id);
        } else {
          break;
        }
        depth++;
      }
    }

    const location = await Location.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('parent_location_id', 'location_name building floor room_number zone_type');

    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'Location not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Location updated successfully',
      data: location
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating location',
      error: error.message
    });
  }
};

// Delete location
const deleteLocation = async (req, res) => {
  try {
    const location = await Location.findById(req.params.id);

    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'Location not found'
      });
    }

    // Check if location has children
    const childLocations = await Location.find({ parent_location_id: req.params.id });
    if (childLocations.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete location with child locations. Please reassign or delete child locations first.',
        childCount: childLocations.length
      });
    }

    await Location.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Location deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting location',
      error: error.message
    });
  }
};

// Get child locations
const getChildLocations = async (req, res) => {
  try {
    const locations = await Location.find({ parent_location_id: req.params.id })
      .populate('parent_location_id', 'location_name building floor room_number')
      .sort({ location_name: 1 });
    
    res.status(200).json({
      success: true,
      count: locations.length,
      data: locations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching child locations',
      error: error.message
    });
  }
};

// Get root locations (locations without parent)
const getRootLocations = async (req, res) => {
  try {
    const locations = await Location.find({ parent_location_id: null })
      .sort({ location_name: 1 });
    
    res.status(200).json({
      success: true,
      count: locations.length,
      data: locations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching root locations',
      error: error.message
    });
  }
};

// Get locations by zone type
const getLocationsByZoneType = async (req, res) => {
  try {
    const locations = await Location.find({ zone_type: req.params.zoneType })
      .populate('parent_location_id', 'location_name building floor room_number')
      .sort({ location_name: 1 });
    
    res.status(200).json({
      success: true,
      count: locations.length,
      data: locations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching locations by zone type',
      error: error.message
    });
  }
};

// Get locations by building
const getLocationsByBuilding = async (req, res) => {
  try {
    const locations = await Location.find({ building: req.params.building })
      .populate('parent_location_id', 'location_name building floor room_number')
      .sort({ floor: 1, room_number: 1 });
    
    res.status(200).json({
      success: true,
      count: locations.length,
      data: locations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching locations by building',
      error: error.message
    });
  }
};

// Get location hierarchy (location with all ancestors)
const getLocationHierarchy = async (req, res) => {
  try {
    const location = await Location.findById(req.params.id)
      .populate('parent_location_id', 'location_name building floor room_number parent_location_id');
    
    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'Location not found'
      });
    }

    const hierarchy = [location];
    let currentLocation = location;

    // Build hierarchy by traversing up the parent chain
    while (currentLocation.parent_location_id) {
      const parent = await Location.findById(currentLocation.parent_location_id)
        .populate('parent_location_id', 'location_name building floor room_number parent_location_id');
      if (parent) {
        hierarchy.unshift(parent);
        currentLocation = parent;
      } else {
        break;
      }
    }

    res.status(200).json({
      success: true,
      data: hierarchy
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching location hierarchy',
      error: error.message
    });
  }
};

// Update coordinates
const updateCoordinates = async (req, res) => {
  try {
    const { id } = req.params;
    const { latitude, longitude } = req.body;

    if (latitude !== undefined && (latitude < -90 || latitude > 90)) {
      return res.status(400).json({
        success: false,
        message: 'Latitude must be between -90 and 90'
      });
    }

    if (longitude !== undefined && (longitude < -180 || longitude > 180)) {
      return res.status(400).json({
        success: false,
        message: 'Longitude must be between -180 and 180'
      });
    }

    const location = await Location.findByIdAndUpdate(
      id,
      { $set: { coordinates: { latitude, longitude } } },
      { new: true, runValidators: true }
    )
      .populate('parent_location_id', 'location_name building floor room_number');

    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'Location not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Coordinates updated successfully',
      data: location
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating coordinates',
      error: error.message
    });
  }
};

module.exports = {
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
};

