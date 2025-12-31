const SecurityAlert = require('../models/SecurityAlert');
const Asset = require('../models/Asset');
const Location = require('../models/Location');
const AnomalyDetection = require('../models/AnomalyDetection');

// Get all security alerts
const getAllSecurityAlerts = async (req, res) => {
  try {
    const {
      alert_type,
      asset_id,
      location_id,
      detection_id,
      severity,
      status,
      start_date,
      end_date,
      page = 1,
      limit = 10,
      sort = '-triggered_at'
    } = req.query;

    const query = {};

    // Build query filters
    if (alert_type) query.alert_type = alert_type;
    if (asset_id) query.asset_id = asset_id;
    if (location_id) query.location_id = location_id;
    if (detection_id) query.detection_id = detection_id;
    if (severity) query.severity = severity;
    if (status) query.status = status;

    // Date range filter
    if (start_date || end_date) {
      query.triggered_at = {};
      if (start_date) query.triggered_at.$gte = new Date(start_date);
      if (end_date) query.triggered_at.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const alerts = await SecurityAlert.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('detection_id', 'detection_type confidence_score')
      .populate('acknowledged_by_user_id', 'full_name email username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await SecurityAlert.countDocuments(query);

    res.status(200).json({
      success: true,
      count: alerts.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: alerts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching security alerts',
      error: error.message
    });
  }
};

// Get security alert by ID
const getSecurityAlertById = async (req, res) => {
  try {
    const alert = await SecurityAlert.findById(req.params.id)
      .populate('asset_id', 'asset_tag asset_name asset_status current_location_id condition')
      .populate('location_id', 'location_name building floor room_number zone_type coordinates')
      .populate('detection_id', 'detection_type confidence_score severity detected_at')
      .populate('acknowledged_by_user_id', 'full_name email username');
    
    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Security alert not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: alert
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching security alert',
      error: error.message
    });
  }
};

// Create new security alert
const createSecurityAlert = async (req, res) => {
  try {
    const {
      alert_type,
      asset_id,
      location_id,
      detection_id,
      severity,
      message,
      triggered_at
    } = req.body;

    // Validate asset if provided
    if (asset_id) {
      const asset = await Asset.findById(asset_id);
      if (!asset) {
        return res.status(400).json({
          success: false,
          message: 'Asset not found'
        });
      }
    }

    // Validate location if provided
    if (location_id) {
      const location = await Location.findById(location_id);
      if (!location) {
        return res.status(400).json({
          success: false,
          message: 'Location not found'
        });
      }
    }

    // Validate detection if provided
    if (detection_id) {
      const detection = await AnomalyDetection.findById(detection_id);
      if (!detection) {
        return res.status(400).json({
          success: false,
          message: 'Anomaly detection not found'
        });
      }
    }

    const alert = new SecurityAlert({
      alert_type,
      asset_id: asset_id || null,
      location_id: location_id || null,
      detection_id: detection_id || null,
      severity: severity || 'medium',
      message,
      triggered_at: triggered_at || new Date(),
      status: 'new'
    });

    const savedAlert = await alert.save();
    
    const populatedAlert = await SecurityAlert.findById(savedAlert._id)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('detection_id', 'detection_type confidence_score')
      .populate('acknowledged_by_user_id', 'full_name email username');

    res.status(201).json({
      success: true,
      message: 'Security alert created successfully',
      data: populatedAlert
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating security alert',
      error: error.message
    });
  }
};

// Update security alert
const updateSecurityAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Calculate resolution_time if status is being changed to resolved
    if (updateData.status === 'resolved') {
      const alert = await SecurityAlert.findById(id);
      if (alert && alert.triggered_at) {
        const resolvedAt = updateData.acknowledged_at || new Date();
        const diffMs = resolvedAt - alert.triggered_at;
        updateData.resolution_time = Math.floor(diffMs / (1000 * 60)); // Convert to minutes
      }
    }

    const alert = await SecurityAlert.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('detection_id', 'detection_type confidence_score')
      .populate('acknowledged_by_user_id', 'full_name email username');

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Security alert not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Security alert updated successfully',
      data: alert
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating security alert',
      error: error.message
    });
  }
};

// Delete security alert
const deleteSecurityAlert = async (req, res) => {
  try {
    const alert = await SecurityAlert.findByIdAndDelete(req.params.id);

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Security alert not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Security alert deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting security alert',
      error: error.message
    });
  }
};

// Acknowledge security alert
const acknowledgeSecurityAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const { acknowledged_by_user_id } = req.body;

    if (!acknowledged_by_user_id) {
      return res.status(400).json({
        success: false,
        message: 'acknowledged_by_user_id is required'
      });
    }

    const alert = await SecurityAlert.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'acknowledged',
          acknowledged_at: new Date(),
          acknowledged_by_user_id
        }
      },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('detection_id', 'detection_type confidence_score')
      .populate('acknowledged_by_user_id', 'full_name email username');

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Security alert not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Security alert acknowledged successfully',
      data: alert
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error acknowledging security alert',
      error: error.message
    });
  }
};

// Update alert status
const updateAlertStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, acknowledged_by_user_id } = req.body;

    if (!status || !['new', 'acknowledged', 'investigating', 'resolved', 'false_alarm'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: new, acknowledged, investigating, resolved, false_alarm'
      });
    }

    const updateData = { status };

    // Set acknowledged_at if status is being changed to acknowledged or beyond
    if (['acknowledged', 'investigating', 'resolved'].includes(status) && acknowledged_by_user_id) {
      const alert = await SecurityAlert.findById(id);
      if (alert && !alert.acknowledged_at) {
        updateData.acknowledged_at = new Date();
        updateData.acknowledged_by_user_id = acknowledged_by_user_id;
      }
    }

    // Calculate resolution_time if status is resolved
    if (status === 'resolved') {
      const alert = await SecurityAlert.findById(id);
      if (alert && alert.triggered_at) {
        const resolvedAt = updateData.acknowledged_at || new Date();
        const diffMs = resolvedAt - alert.triggered_at;
        updateData.resolution_time = Math.floor(diffMs / (1000 * 60));
      }
    }

    const alert = await SecurityAlert.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('detection_id', 'detection_type confidence_score')
      .populate('acknowledged_by_user_id', 'full_name email username');

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Security alert not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Alert status updated successfully',
      data: alert
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating alert status',
      error: error.message
    });
  }
};

// Get new/unacknowledged alerts
const getNewAlerts = async (req, res) => {
  try {
    const { severity, alert_type } = req.query;

    const query = { status: 'new' };
    if (severity) query.severity = severity;
    if (alert_type) query.alert_type = alert_type;

    const alerts = await SecurityAlert.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('detection_id', 'detection_type confidence_score')
      .sort({ severity: 1, triggered_at: -1 });
    
    res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching new alerts',
      error: error.message
    });
  }
};

// Get critical alerts
const getCriticalAlerts = async (req, res) => {
  try {
    const { status, resolved } = req.query;

    const query = { severity: 'critical' };
    if (status) query.status = status;
    if (resolved === 'true') {
      query.status = 'resolved';
    } else if (resolved === 'false') {
      query.status = { $ne: 'resolved' };
    }

    const alerts = await SecurityAlert.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('detection_id', 'detection_type confidence_score')
      .populate('acknowledged_by_user_id', 'full_name email username')
      .sort({ triggered_at: -1 });
    
    res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching critical alerts',
      error: error.message
    });
  }
};

// Get alerts by asset
const getAlertsByAsset = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { status, alert_type, limit = 50 } = req.query;

    const query = { asset_id };
    if (status) query.status = status;
    if (alert_type) query.alert_type = alert_type;

    const alerts = await SecurityAlert.find(query)
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('detection_id', 'detection_type confidence_score')
      .populate('acknowledged_by_user_id', 'full_name email username')
      .sort({ triggered_at: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching alerts by asset',
      error: error.message
    });
  }
};

// Get alerts by location
const getAlertsByLocation = async (req, res) => {
  try {
    const { location_id } = req.params;
    const { status, alert_type } = req.query;

    const query = { location_id };
    if (status) query.status = status;
    if (alert_type) query.alert_type = alert_type;

    const alerts = await SecurityAlert.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('detection_id', 'detection_type confidence_score')
      .populate('acknowledged_by_user_id', 'full_name email username')
      .sort({ triggered_at: -1 });
    
    res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching alerts by location',
      error: error.message
    });
  }
};

// Get security alert statistics
const getSecurityAlertStatistics = async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const query = {};
    if (start_date || end_date) {
      query.triggered_at = {};
      if (start_date) query.triggered_at.$gte = new Date(start_date);
      if (end_date) query.triggered_at.$lte = new Date(end_date);
    }

    const alerts = await SecurityAlert.find(query);

    const stats = {
      total_alerts: alerts.length,
      by_status: {
        new: 0,
        acknowledged: 0,
        investigating: 0,
        resolved: 0,
        false_alarm: 0
      },
      by_type: {},
      by_severity: {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0
      },
      average_resolution_time: 0,
      total_resolved: 0
    };

    let totalResolutionTime = 0;
    let resolvedCount = 0;

    alerts.forEach(alert => {
      // Count by status
      if (stats.by_status[alert.status] !== undefined) {
        stats.by_status[alert.status]++;
      }

      // Count by type
      if (!stats.by_type[alert.alert_type]) {
        stats.by_type[alert.alert_type] = {
          total: 0,
          resolved: 0,
          false_alarms: 0
        };
      }
      stats.by_type[alert.alert_type].total++;
      if (alert.status === 'resolved') stats.by_type[alert.alert_type].resolved++;
      if (alert.status === 'false_alarm') stats.by_type[alert.alert_type].false_alarms++;

      // Count by severity
      if (stats.by_severity[alert.severity] !== undefined) {
        stats.by_severity[alert.severity]++;
      }

      // Calculate resolution time
      if (alert.resolution_time !== null && alert.resolution_time !== undefined) {
        totalResolutionTime += alert.resolution_time;
        resolvedCount++;
      }
    });

    if (resolvedCount > 0) {
      stats.average_resolution_time = Math.floor(totalResolutionTime / resolvedCount);
    }
    stats.total_resolved = resolvedCount;

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching security alert statistics',
      error: error.message
    });
  }
};

// Get recent alerts
const getRecentAlerts = async (req, res) => {
  try {
    const { hours = 24, limit = 50 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setHours(cutoffDate.getHours() - parseInt(hours));

    const alerts = await SecurityAlert.find({
      triggered_at: { $gte: cutoffDate }
    })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('location_id', 'location_name building floor room_number zone_type')
      .populate('detection_id', 'detection_type confidence_score')
      .populate('acknowledged_by_user_id', 'full_name email username')
      .sort({ triggered_at: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent alerts',
      error: error.message
    });
  }
};

module.exports = {
  getAllSecurityAlerts,
  getSecurityAlertById,
  createSecurityAlert,
  updateSecurityAlert,
  deleteSecurityAlert,
  acknowledgeSecurityAlert,
  updateAlertStatus,
  getNewAlerts,
  getCriticalAlerts,
  getAlertsByAsset,
  getAlertsByLocation,
  getSecurityAlertStatistics,
  getRecentAlerts
};

