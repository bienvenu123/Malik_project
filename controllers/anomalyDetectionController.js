const AnomalyDetection = require('../models/AnomalyDetection');
const Asset = require('../models/Asset');
const Location = require('../models/Location');

// Get all anomaly detections
const getAllAnomalyDetections = async (req, res) => {
  try {
    const {
      asset_id,
      detection_type,
      severity,
      location_id,
      user_id,
      is_false_positive,
      resolved,
      min_confidence,
      start_date,
      end_date,
      page = 1,
      limit = 10,
      sort = '-detected_at'
    } = req.query;

    const query = {};

    // Build query filters
    if (asset_id) query.asset_id = asset_id;
    if (detection_type) query.detection_type = detection_type;
    if (severity) query.severity = severity;
    if (location_id) query.location_id = location_id;
    if (user_id) query.user_id = user_id;
    if (is_false_positive !== undefined) query.is_false_positive = is_false_positive === 'true';
    if (min_confidence) query.confidence_score = { $gte: parseFloat(min_confidence) };

    // Filter for resolved/unresolved
    if (resolved === 'true') {
      query.resolved_at = { $ne: null };
    } else if (resolved === 'false') {
      query.resolved_at = null;
    }

    // Date range filter
    if (start_date || end_date) {
      query.detected_at = {};
      if (start_date) query.detected_at.$gte = new Date(start_date);
      if (end_date) query.detected_at.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const detections = await AnomalyDetection.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('expected_location_id', 'location_name building floor room_number')
      .populate('user_id', 'full_name email username')
      .populate('resolved_by_user_id', 'full_name email username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AnomalyDetection.countDocuments(query);

    res.status(200).json({
      success: true,
      count: detections.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: detections
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching anomaly detections',
      error: error.message
    });
  }
};

// Get anomaly detection by ID
const getAnomalyDetectionById = async (req, res) => {
  try {
    const detection = await AnomalyDetection.findById(req.params.id)
      .populate('asset_id', 'asset_tag asset_name asset_status current_location_id')
      .populate('location_id', 'location_name building floor room_number zone_type coordinates')
      .populate('expected_location_id', 'location_name building floor room_number')
      .populate('user_id', 'full_name email username')
      .populate('resolved_by_user_id', 'full_name email username');
    
    if (!detection) {
      return res.status(404).json({
        success: false,
        message: 'Anomaly detection not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: detection
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching anomaly detection',
      error: error.message
    });
  }
};

// Create new anomaly detection
const createAnomalyDetection = async (req, res) => {
  try {
    const {
      asset_id,
      detection_type,
      severity,
      confidence_score,
      detected_at,
      location_id,
      expected_location_id,
      user_id,
      ai_model_version
    } = req.body;

    // Validate asset exists
    const asset = await Asset.findById(asset_id);
    if (!asset) {
      return res.status(400).json({
        success: false,
        message: 'Asset not found'
      });
    }

    // Validate location exists
    const location = await Location.findById(location_id);
    if (!location) {
      return res.status(400).json({
        success: false,
        message: 'Location not found'
      });
    }

    // Validate expected_location if provided
    if (expected_location_id) {
      const expectedLocation = await Location.findById(expected_location_id);
      if (!expectedLocation) {
        return res.status(400).json({
          success: false,
          message: 'Expected location not found'
        });
      }
    }

    const detection = new AnomalyDetection({
      asset_id,
      detection_type,
      severity: severity || 'medium',
      confidence_score,
      detected_at: detected_at || new Date(),
      location_id,
      expected_location_id: expected_location_id || null,
      user_id: user_id || null,
      ai_model_version: ai_model_version || null,
      is_false_positive: false,
      resolved_at: null,
      resolved_by_user_id: null
    });

    const savedDetection = await detection.save();
    
    const populatedDetection = await AnomalyDetection.findById(savedDetection._id)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('expected_location_id', 'location_name building floor room_number')
      .populate('user_id', 'full_name email username');

    res.status(201).json({
      success: true,
      message: 'Anomaly detection created successfully',
      data: populatedDetection
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating anomaly detection',
      error: error.message
    });
  }
};

// Update anomaly detection
const updateAnomalyDetection = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const detection = await AnomalyDetection.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('expected_location_id', 'location_name building floor room_number')
      .populate('user_id', 'full_name email username')
      .populate('resolved_by_user_id', 'full_name email username');

    if (!detection) {
      return res.status(404).json({
        success: false,
        message: 'Anomaly detection not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Anomaly detection updated successfully',
      data: detection
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating anomaly detection',
      error: error.message
    });
  }
};

// Delete anomaly detection
const deleteAnomalyDetection = async (req, res) => {
  try {
    const detection = await AnomalyDetection.findByIdAndDelete(req.params.id);

    if (!detection) {
      return res.status(404).json({
        success: false,
        message: 'Anomaly detection not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Anomaly detection deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting anomaly detection',
      error: error.message
    });
  }
};

// Mark as false positive
const markAsFalsePositive = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolved_by_user_id, resolution_notes } = req.body;

    const detection = await AnomalyDetection.findByIdAndUpdate(
      id,
      {
        $set: {
          is_false_positive: true,
          resolved_at: new Date(),
          resolved_by_user_id: resolved_by_user_id || null,
          resolution_notes: resolution_notes || null
        }
      },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('resolved_by_user_id', 'full_name email username');

    if (!detection) {
      return res.status(404).json({
        success: false,
        message: 'Anomaly detection not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Anomaly detection marked as false positive',
      data: detection
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error marking as false positive',
      error: error.message
    });
  }
};

// Resolve anomaly detection
const resolveAnomalyDetection = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolved_by_user_id, resolution_notes } = req.body;

    if (!resolved_by_user_id) {
      return res.status(400).json({
        success: false,
        message: 'resolved_by_user_id is required'
      });
    }

    const detection = await AnomalyDetection.findByIdAndUpdate(
      id,
      {
        $set: {
          resolved_at: new Date(),
          resolved_by_user_id,
          resolution_notes: resolution_notes || null
        }
      },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('resolved_by_user_id', 'full_name email username');

    if (!detection) {
      return res.status(404).json({
        success: false,
        message: 'Anomaly detection not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Anomaly detection resolved successfully',
      data: detection
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error resolving anomaly detection',
      error: error.message
    });
  }
};

// Get unresolved anomaly detections
const getUnresolvedDetections = async (req, res) => {
  try {
    const { severity, detection_type, min_confidence } = req.query;

    const query = { resolved_at: null };
    if (severity) query.severity = severity;
    if (detection_type) query.detection_type = detection_type;
    if (min_confidence) query.confidence_score = { $gte: parseFloat(min_confidence) };

    const detections = await AnomalyDetection.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('expected_location_id', 'location_name building floor room_number')
      .populate('user_id', 'full_name email username')
      .sort({ severity: 1, confidence_score: -1, detected_at: -1 });
    
    res.status(200).json({
      success: true,
      count: detections.length,
      data: detections
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching unresolved detections',
      error: error.message
    });
  }
};

// Get anomaly detections by asset
const getAnomalyDetectionsByAsset = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { resolved, detection_type, limit = 50 } = req.query;

    const query = { asset_id };
    if (resolved === 'true') {
      query.resolved_at = { $ne: null };
    } else if (resolved === 'false') {
      query.resolved_at = null;
    }
    if (detection_type) query.detection_type = detection_type;

    const detections = await AnomalyDetection.find(query)
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('expected_location_id', 'location_name building floor room_number')
      .populate('user_id', 'full_name email username')
      .populate('resolved_by_user_id', 'full_name email username')
      .sort({ detected_at: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: detections.length,
      data: detections
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching anomaly detections by asset',
      error: error.message
    });
  }
};

// Get critical anomaly detections
const getCriticalDetections = async (req, res) => {
  try {
    const { resolved, min_confidence } = req.query;

    const query = { severity: 'critical' };
    if (resolved === 'true') {
      query.resolved_at = { $ne: null };
    } else if (resolved === 'false') {
      query.resolved_at = null;
    }
    if (min_confidence) query.confidence_score = { $gte: parseFloat(min_confidence) };

    const detections = await AnomalyDetection.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('expected_location_id', 'location_name building floor room_number')
      .populate('user_id', 'full_name email username')
      .sort({ confidence_score: -1, detected_at: -1 });
    
    res.status(200).json({
      success: true,
      count: detections.length,
      data: detections
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching critical detections',
      error: error.message
    });
  }
};

// Get anomaly detection statistics
const getAnomalyDetectionStatistics = async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const query = {};
    if (start_date || end_date) {
      query.detected_at = {};
      if (start_date) query.detected_at.$gte = new Date(start_date);
      if (end_date) query.detected_at.$lte = new Date(end_date);
    }

    const detections = await AnomalyDetection.find(query);

    const stats = {
      total_detections: detections.length,
      unresolved: detections.filter(d => !d.resolved_at).length,
      resolved: detections.filter(d => d.resolved_at).length,
      false_positives: detections.filter(d => d.is_false_positive).length,
      by_type: {},
      by_severity: {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0
      },
      average_confidence: 0,
      by_model_version: {}
    };

    let totalConfidence = 0;

    detections.forEach(detection => {
      // Count by type
      if (!stats.by_type[detection.detection_type]) {
        stats.by_type[detection.detection_type] = {
          total: 0,
          unresolved: 0,
          false_positives: 0
        };
      }
      stats.by_type[detection.detection_type].total++;
      if (!detection.resolved_at) stats.by_type[detection.detection_type].unresolved++;
      if (detection.is_false_positive) stats.by_type[detection.detection_type].false_positives++;

      // Count by severity
      if (stats.by_severity[detection.severity] !== undefined) {
        stats.by_severity[detection.severity]++;
      }

      // Track confidence
      totalConfidence += detection.confidence_score || 0;

      // Count by model version
      if (detection.ai_model_version) {
        stats.by_model_version[detection.ai_model_version] = 
          (stats.by_model_version[detection.ai_model_version] || 0) + 1;
      }
    });

    if (detections.length > 0) {
      stats.average_confidence = totalConfidence / detections.length;
    }

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching anomaly detection statistics',
      error: error.message
    });
  }
};

// Get recent anomaly detections
const getRecentAnomalyDetections = async (req, res) => {
  try {
    const { hours = 24, limit = 50 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setHours(cutoffDate.getHours() - parseInt(hours));

    const detections = await AnomalyDetection.find({
      detected_at: { $gte: cutoffDate }
    })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('expected_location_id', 'location_name building floor room_number')
      .populate('user_id', 'full_name email username')
      .sort({ detected_at: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: detections.length,
      data: detections
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent anomaly detections',
      error: error.message
    });
  }
};

module.exports = {
  getAllAnomalyDetections,
  getAnomalyDetectionById,
  createAnomalyDetection,
  updateAnomalyDetection,
  deleteAnomalyDetection,
  markAsFalsePositive,
  resolveAnomalyDetection,
  getUnresolvedDetections,
  getAnomalyDetectionsByAsset,
  getCriticalDetections,
  getAnomalyDetectionStatistics,
  getRecentAnomalyDetections
};

