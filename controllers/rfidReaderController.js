const RFIDReader = require('../models/RFIDReader');
const Location = require('../models/Location');

// Get all RFID readers
const getAllRFIDReaders = async (req, res) => {
  try {
    const {
      location_id,
      status,
      ip_address,
      page = 1,
      limit = 10,
      sort = '-created_at'
    } = req.query;

    const query = {};

    // Build query filters
    if (location_id) query.location_id = location_id;
    if (status) query.status = status;
    if (ip_address) query.ip_address = ip_address;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const readers = await RFIDReader.find(query)
      .populate('location_id', 'location_name building floor room_number zone_type')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await RFIDReader.countDocuments(query);

    res.status(200).json({
      success: true,
      count: readers.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: readers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching RFID readers',
      error: error.message
    });
  }
};

// Get RFID reader by ID
const getRFIDReaderById = async (req, res) => {
  try {
    const reader = await RFIDReader.findById(req.params.id)
      .populate('location_id', 'location_name building floor room_number zone_type coordinates');
    
    if (!reader) {
      return res.status(404).json({
        success: false,
        message: 'RFID reader not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: reader
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching RFID reader',
      error: error.message
    });
  }
};

// Get RFID reader by name
const getRFIDReaderByName = async (req, res) => {
  try {
    const reader = await RFIDReader.findOne({ reader_name: req.params.name })
      .populate('location_id', 'location_name building floor room_number zone_type');
    
    if (!reader) {
      return res.status(404).json({
        success: false,
        message: 'RFID reader not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: reader
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching RFID reader',
      error: error.message
    });
  }
};

// Get RFID reader by IP address
const getRFIDReaderByIP = async (req, res) => {
  try {
    const reader = await RFIDReader.findOne({ ip_address: req.params.ip })
      .populate('location_id', 'location_name building floor room_number zone_type');
    
    if (!reader) {
      return res.status(404).json({
        success: false,
        message: 'RFID reader not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: reader
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching RFID reader',
      error: error.message
    });
  }
};

// Create new RFID reader
const createRFIDReader = async (req, res) => {
  try {
    const {
      reader_name,
      location_id,
      ip_address,
      mac_address,
      status,
      firmware_version,
      installation_date
    } = req.body;

    // Validate location exists
    const location = await Location.findById(location_id);
    if (!location) {
      return res.status(400).json({
        success: false,
        message: 'Location not found'
      });
    }

    // Check if reader name already exists
    const existingReaderByName = await RFIDReader.findOne({ reader_name });
    if (existingReaderByName) {
      return res.status(400).json({
        success: false,
        message: 'RFID reader with this name already exists'
      });
    }

    // Check if IP address already exists
    const existingReaderByIP = await RFIDReader.findOne({ ip_address });
    if (existingReaderByIP) {
      return res.status(400).json({
        success: false,
        message: 'RFID reader with this IP address already exists'
      });
    }

    const reader = new RFIDReader({
      reader_name,
      location_id,
      ip_address,
      mac_address,
      status: status || 'offline',
      firmware_version,
      installation_date: installation_date || new Date()
    });

    const savedReader = await reader.save();
    
    // Update location's has_rfid_reader flag
    await Location.findByIdAndUpdate(location_id, {
      has_rfid_reader: true
    });

    const populatedReader = await RFIDReader.findById(savedReader._id)
      .populate('location_id', 'location_name building floor room_number zone_type');

    res.status(201).json({
      success: true,
      message: 'RFID reader created successfully',
      data: populatedReader
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating RFID reader',
      error: error.message
    });
  }
};

// Update RFID reader
const updateRFIDReader = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // If IP address is being updated, check for duplicates
    if (updateData.ip_address) {
      const existingReader = await RFIDReader.findOne({
        ip_address: updateData.ip_address,
        _id: { $ne: id }
      });

      if (existingReader) {
        return res.status(400).json({
          success: false,
          message: 'RFID reader with this IP address already exists'
        });
      }
    }

    // If reader name is being updated, check for duplicates
    if (updateData.reader_name) {
      const existingReader = await RFIDReader.findOne({
        reader_name: updateData.reader_name,
        _id: { $ne: id }
      });

      if (existingReader) {
        return res.status(400).json({
          success: false,
          message: 'RFID reader with this name already exists'
        });
      }
    }

    // If location is being updated, validate it exists
    if (updateData.location_id) {
      const location = await Location.findById(updateData.location_id);
      if (!location) {
        return res.status(400).json({
          success: false,
          message: 'Location not found'
        });
      }
    }

    const reader = await RFIDReader.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('location_id', 'location_name building floor room_number zone_type');

    if (!reader) {
      return res.status(404).json({
        success: false,
        message: 'RFID reader not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'RFID reader updated successfully',
      data: reader
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating RFID reader',
      error: error.message
    });
  }
};

// Delete RFID reader
const deleteRFIDReader = async (req, res) => {
  try {
    const reader = await RFIDReader.findById(req.params.id);

    if (!reader) {
      return res.status(404).json({
        success: false,
        message: 'RFID reader not found'
      });
    }

    // Update location's has_rfid_reader flag if this was the only reader
    const otherReaders = await RFIDReader.find({
      location_id: reader.location_id,
      _id: { $ne: reader._id }
    });

    if (otherReaders.length === 0) {
      await Location.findByIdAndUpdate(reader.location_id, {
        has_rfid_reader: false
      });
    }

    await RFIDReader.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'RFID reader deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting RFID reader',
      error: error.message
    });
  }
};

// Get RFID readers by location
const getRFIDReadersByLocation = async (req, res) => {
  try {
    const readers = await RFIDReader.find({ location_id: req.params.locationId })
      .populate('location_id', 'location_name building floor room_number zone_type')
      .sort({ reader_name: 1 });
    
    res.status(200).json({
      success: true,
      count: readers.length,
      data: readers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching RFID readers by location',
      error: error.message
    });
  }
};

// Get RFID readers by status
const getRFIDReadersByStatus = async (req, res) => {
  try {
    const readers = await RFIDReader.find({ status: req.params.status })
      .populate('location_id', 'location_name building floor room_number zone_type')
      .sort({ reader_name: 1 });
    
    res.status(200).json({
      success: true,
      count: readers.length,
      data: readers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching RFID readers by status',
      error: error.message
    });
  }
};

// Update RFID reader heartbeat
const updateHeartbeat = async (req, res) => {
  try {
    const { id } = req.params;
    const { ip_address } = req.body;

    // If IP address is provided, find reader by IP instead of ID
    let reader;
    if (ip_address) {
      reader = await RFIDReader.findOneAndUpdate(
        { ip_address },
        { 
          $set: { 
            last_heartbeat: new Date(),
            status: 'online'
          }
        },
        { new: true }
      );
    } else {
      reader = await RFIDReader.findByIdAndUpdate(
        id,
        { 
          $set: { 
            last_heartbeat: new Date(),
            status: 'online'
          }
        },
        { new: true }
      );
    }

    if (!reader) {
      return res.status(404).json({
        success: false,
        message: 'RFID reader not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Heartbeat updated successfully',
      data: reader
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating heartbeat',
      error: error.message
    });
  }
};

// Update RFID reader status
const updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['online', 'offline', 'maintenance'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: online, offline, maintenance'
      });
    }

    const reader = await RFIDReader.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true, runValidators: true }
    )
      .populate('location_id', 'location_name building floor room_number zone_type');

    if (!reader) {
      return res.status(404).json({
        success: false,
        message: 'RFID reader not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Status updated successfully',
      data: reader
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating status',
      error: error.message
    });
  }
};

// Get offline readers (readers that haven't sent heartbeat in specified minutes)
const getOfflineReaders = async (req, res) => {
  try {
    const { minutes = 5 } = req.query;
    const cutoffTime = new Date();
    cutoffTime.setMinutes(cutoffTime.getMinutes() - parseInt(minutes));

    const readers = await RFIDReader.find({
      $or: [
        { last_heartbeat: { $lt: cutoffTime } },
        { last_heartbeat: null },
        { status: 'offline' }
      ]
    })
      .populate('location_id', 'location_name building floor room_number zone_type')
      .sort({ last_heartbeat: 1 });
    
    res.status(200).json({
      success: true,
      count: readers.length,
      data: readers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching offline readers',
      error: error.message
    });
  }
};

module.exports = {
  getAllRFIDReaders,
  getRFIDReaderById,
  getRFIDReaderByName,
  getRFIDReaderByIP,
  createRFIDReader,
  updateRFIDReader,
  deleteRFIDReader,
  getRFIDReadersByLocation,
  getRFIDReadersByStatus,
  updateHeartbeat,
  updateStatus,
  getOfflineReaders
};

