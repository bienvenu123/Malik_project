const AssetLocationHistory = require('../models/AssetLocationHistory');
const Asset = require('../models/Asset');

// Get all location history records
const getAllLocationHistory = async (req, res) => {
  try {
    const {
      asset_id,
      from_location_id,
      to_location_id,
      moved_by_user_id,
      movement_type,
      start_date,
      end_date,
      page = 1,
      limit = 10,
      sort = '-timestamp'
    } = req.query;

    const query = {};

    // Build query filters
    if (asset_id) query.asset_id = asset_id;
    if (from_location_id) query.from_location_id = from_location_id;
    if (to_location_id) query.to_location_id = to_location_id;
    if (moved_by_user_id) query.moved_by_user_id = moved_by_user_id;
    if (movement_type) query.movement_type = movement_type;

    // Date range filter
    if (start_date || end_date) {
      query.timestamp = {};
      if (start_date) query.timestamp.$gte = new Date(start_date);
      if (end_date) query.timestamp.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const history = await AssetLocationHistory.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('from_location_id', 'location_name building floor room_number')
      .populate('to_location_id', 'location_name building floor room_number')
      .populate('moved_by_user_id', 'full_name email username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AssetLocationHistory.countDocuments(query);

    res.status(200).json({
      success: true,
      count: history.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching location history',
      error: error.message
    });
  }
};

// Get location history by ID
const getLocationHistoryById = async (req, res) => {
  try {
    const history = await AssetLocationHistory.findById(req.params.id)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('from_location_id', 'location_name building floor room_number zone_type')
      .populate('to_location_id', 'location_name building floor room_number zone_type')
      .populate('moved_by_user_id', 'full_name email username');
    
    if (!history) {
      return res.status(404).json({
        success: false,
        message: 'Location history record not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching location history',
      error: error.message
    });
  }
};

// Create new location history record
const createLocationHistory = async (req, res) => {
  try {
    const {
      asset_id,
      from_location_id,
      to_location_id,
      moved_by_user_id,
      movement_type,
      timestamp,
      duration_at_location,
      rfid_reader_id,
      notes
    } = req.body;

    // Validate asset exists
    const asset = await Asset.findById(asset_id);
    if (!asset) {
      return res.status(400).json({
        success: false,
        message: 'Asset not found'
      });
    }

    // Calculate duration if not provided and from_location exists
    let calculatedDuration = duration_at_location || 0;
    if (from_location_id && !duration_at_location) {
      // Get the last movement to from_location to calculate duration
      const lastMovement = await AssetLocationHistory.findOne({
        asset_id,
        to_location_id: from_location_id
      }).sort({ timestamp: -1 });

      if (lastMovement) {
        const movementTime = timestamp ? new Date(timestamp) : new Date();
        calculatedDuration = Math.floor((movementTime - lastMovement.timestamp) / 1000); // Duration in seconds
      }
    }

    const history = new AssetLocationHistory({
      asset_id,
      from_location_id: from_location_id || null,
      to_location_id,
      moved_by_user_id: moved_by_user_id || null,
      movement_type: movement_type || 'manual',
      timestamp: timestamp || new Date(),
      duration_at_location: calculatedDuration,
      rfid_reader_id: rfid_reader_id || null,
      notes
    });

    const savedHistory = await history.save();
    
    // Update asset's current location
    await Asset.findByIdAndUpdate(asset_id, {
      current_location_id: to_location_id
    });

    const populatedHistory = await AssetLocationHistory.findById(savedHistory._id)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('from_location_id', 'location_name building floor room_number')
      .populate('to_location_id', 'location_name building floor room_number')
      .populate('moved_by_user_id', 'full_name email username');

    res.status(201).json({
      success: true,
      message: 'Location history record created successfully',
      data: populatedHistory
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating location history',
      error: error.message
    });
  }
};

// Update location history record
const updateLocationHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const history = await AssetLocationHistory.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('from_location_id', 'location_name building floor room_number')
      .populate('to_location_id', 'location_name building floor room_number')
      .populate('moved_by_user_id', 'full_name email username');

    if (!history) {
      return res.status(404).json({
        success: false,
        message: 'Location history record not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Location history record updated successfully',
      data: history
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating location history',
      error: error.message
    });
  }
};

// Delete location history record
const deleteLocationHistory = async (req, res) => {
  try {
    const history = await AssetLocationHistory.findByIdAndDelete(req.params.id);

    if (!history) {
      return res.status(404).json({
        success: false,
        message: 'Location history record not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Location history record deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting location history',
      error: error.message
    });
  }
};

// Get location history for a specific asset
const getAssetLocationHistory = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { limit = 50 } = req.query;

    const history = await AssetLocationHistory.find({ asset_id })
      .populate('from_location_id', 'location_name building floor room_number')
      .populate('to_location_id', 'location_name building floor room_number')
      .populate('moved_by_user_id', 'full_name email username')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching asset location history',
      error: error.message
    });
  }
};

// Get current location of an asset
const getAssetCurrentLocation = async (req, res) => {
  try {
    const { asset_id } = req.params;

    const lastMovement = await AssetLocationHistory.findOne({ asset_id })
      .populate('to_location_id', 'location_name building floor room_number zone_type coordinates')
      .populate('moved_by_user_id', 'full_name email username')
      .sort({ timestamp: -1 });

    if (!lastMovement) {
      return res.status(404).json({
        success: false,
        message: 'No location history found for this asset'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        current_location: lastMovement.to_location_id,
        last_moved_at: lastMovement.timestamp,
        moved_by: lastMovement.moved_by_user_id,
        movement_type: lastMovement.movement_type
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching asset current location',
      error: error.message
    });
  }
};

// Get movements by location
const getMovementsByLocation = async (req, res) => {
  try {
    const { location_id } = req.params;
    const { direction = 'both' } = req.query; // 'from', 'to', or 'both'

    const query = {};
    if (direction === 'from') {
      query.from_location_id = location_id;
    } else if (direction === 'to') {
      query.to_location_id = location_id;
    } else {
      query.$or = [
        { from_location_id: location_id },
        { to_location_id: location_id }
      ];
    }

    const movements = await AssetLocationHistory.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('from_location_id', 'location_name building floor room_number')
      .populate('to_location_id', 'location_name building floor room_number')
      .populate('moved_by_user_id', 'full_name email username')
      .sort({ timestamp: -1 });
    
    res.status(200).json({
      success: true,
      count: movements.length,
      data: movements
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching movements by location',
      error: error.message
    });
  }
};

// Get movements by user
const getMovementsByUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { start_date, end_date } = req.query;

    const query = { moved_by_user_id: user_id };

    if (start_date || end_date) {
      query.timestamp = {};
      if (start_date) query.timestamp.$gte = new Date(start_date);
      if (end_date) query.timestamp.$lte = new Date(end_date);
    }

    const movements = await AssetLocationHistory.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('from_location_id', 'location_name building floor room_number')
      .populate('to_location_id', 'location_name building floor room_number')
      .sort({ timestamp: -1 });
    
    res.status(200).json({
      success: true,
      count: movements.length,
      data: movements
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching movements by user',
      error: error.message
    });
  }
};

// Get movements by type
const getMovementsByType = async (req, res) => {
  try {
    const { movement_type } = req.params;
    const { start_date, end_date } = req.query;

    const query = { movement_type };

    if (start_date || end_date) {
      query.timestamp = {};
      if (start_date) query.timestamp.$gte = new Date(start_date);
      if (end_date) query.timestamp.$lte = new Date(end_date);
    }

    const movements = await AssetLocationHistory.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('from_location_id', 'location_name building floor room_number')
      .populate('to_location_id', 'location_name building floor room_number')
      .populate('moved_by_user_id', 'full_name email username')
      .sort({ timestamp: -1 });
    
    res.status(200).json({
      success: true,
      count: movements.length,
      data: movements
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching movements by type',
      error: error.message
    });
  }
};

// Get recent movements
const getRecentMovements = async (req, res) => {
  try {
    const { hours = 24, limit = 50 } = req.query;
    const cutoffTime = new Date();
    cutoffTime.setHours(cutoffTime.getHours() - parseInt(hours));

    const movements = await AssetLocationHistory.find({
      timestamp: { $gte: cutoffTime }
    })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('from_location_id', 'location_name building floor room_number')
      .populate('to_location_id', 'location_name building floor room_number')
      .populate('moved_by_user_id', 'full_name email username')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: movements.length,
      data: movements
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent movements',
      error: error.message
    });
  }
};

module.exports = {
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
};

