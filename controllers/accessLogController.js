const AccessLog = require('../models/AccessLog');
const User = require('../models/User');

// Get all access logs
const getAllAccessLogs = async (req, res) => {
  try {
    const {
      user_id,
      action_type,
      resource_type,
      resource_id,
      ip_address,
      success,
      start_date,
      end_date,
      page = 1,
      limit = 10,
      sort = '-timestamp'
    } = req.query;

    const query = {};

    // Build query filters
    if (user_id) query.user_id = user_id;
    if (action_type) query.action_type = action_type;
    if (resource_type) query.resource_type = resource_type;
    if (resource_id) query.resource_id = resource_id;
    if (ip_address) query.ip_address = ip_address;
    if (success !== undefined) query.success = success === 'true';

    // Date range filter
    if (start_date || end_date) {
      query.timestamp = {};
      if (start_date) query.timestamp.$gte = new Date(start_date);
      if (end_date) query.timestamp.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const logs = await AccessLog.find(query)
      .populate('user_id', 'full_name email username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AccessLog.countDocuments(query);

    res.status(200).json({
      success: true,
      count: logs.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching access logs',
      error: error.message
    });
  }
};

// Get access log by ID
const getAccessLogById = async (req, res) => {
  try {
    const log = await AccessLog.findById(req.params.id)
      .populate('user_id', 'full_name email username role_id department_id');
    
    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Access log not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: log
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching access log',
      error: error.message
    });
  }
};

// Create new access log
const createAccessLog = async (req, res) => {
  try {
    const {
      user_id,
      action_type,
      resource_type,
      resource_id,
      ip_address,
      user_agent,
      timestamp,
      success,
      details
    } = req.body;

    // Validate user exists
    const user = await User.findById(user_id);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'User not found'
      });
    }

    const log = new AccessLog({
      user_id,
      action_type,
      resource_type,
      resource_id: resource_id || null,
      ip_address: ip_address || null,
      user_agent: user_agent || null,
      timestamp: timestamp || new Date(),
      success: success !== undefined ? success : true,
      details: details || {}
    });

    const savedLog = await log.save();
    
    const populatedLog = await AccessLog.findById(savedLog._id)
      .populate('user_id', 'full_name email username');

    res.status(201).json({
      success: true,
      message: 'Access log created successfully',
      data: populatedLog
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating access log',
      error: error.message
    });
  }
};

// Update access log
const updateAccessLog = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const log = await AccessLog.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('user_id', 'full_name email username');

    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Access log not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Access log updated successfully',
      data: log
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating access log',
      error: error.message
    });
  }
};

// Delete access log
const deleteAccessLog = async (req, res) => {
  try {
    const log = await AccessLog.findByIdAndDelete(req.params.id);

    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Access log not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Access log deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting access log',
      error: error.message
    });
  }
};

// Get access logs by user
const getAccessLogsByUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { action_type, resource_type, success, start_date, end_date, limit = 100 } = req.query;

    const query = { user_id };
    if (action_type) query.action_type = action_type;
    if (resource_type) query.resource_type = resource_type;
    if (success !== undefined) query.success = success === 'true';

    if (start_date || end_date) {
      query.timestamp = {};
      if (start_date) query.timestamp.$gte = new Date(start_date);
      if (end_date) query.timestamp.$lte = new Date(end_date);
    }

    const logs = await AccessLog.find(query)
      .populate('user_id', 'full_name email username')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: logs.length,
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching access logs by user',
      error: error.message
    });
  }
};

// Get access logs by resource
const getAccessLogsByResource = async (req, res) => {
  try {
    const { resource_type, resource_id } = req.params;
    const { action_type, user_id, success, limit = 100 } = req.query;

    const query = { resource_type, resource_id };
    if (action_type) query.action_type = action_type;
    if (user_id) query.user_id = user_id;
    if (success !== undefined) query.success = success === 'true';

    const logs = await AccessLog.find(query)
      .populate('user_id', 'full_name email username')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: logs.length,
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching access logs by resource',
      error: error.message
    });
  }
};

// Get failed access attempts
const getFailedAccessAttempts = async (req, res) => {
  try {
    const { user_id, start_date, end_date, limit = 100 } = req.query;

    const query = { success: false };
    if (user_id) query.user_id = user_id;

    if (start_date || end_date) {
      query.timestamp = {};
      if (start_date) query.timestamp.$gte = new Date(start_date);
      if (end_date) query.timestamp.$lte = new Date(end_date);
    }

    const logs = await AccessLog.find(query)
      .populate('user_id', 'full_name email username')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: logs.length,
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching failed access attempts',
      error: error.message
    });
  }
};

// Get access logs by action type
const getAccessLogsByActionType = async (req, res) => {
  try {
    const { action_type } = req.params;
    const { resource_type, user_id, start_date, end_date, limit = 100 } = req.query;

    const query = { action_type };
    if (resource_type) query.resource_type = resource_type;
    if (user_id) query.user_id = user_id;

    if (start_date || end_date) {
      query.timestamp = {};
      if (start_date) query.timestamp.$gte = new Date(start_date);
      if (end_date) query.timestamp.$lte = new Date(end_date);
    }

    const logs = await AccessLog.find(query)
      .populate('user_id', 'full_name email username')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: logs.length,
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching access logs by action type',
      error: error.message
    });
  }
};

// Get access logs by IP address
const getAccessLogsByIP = async (req, res) => {
  try {
    const { ip_address } = req.params;
    const { user_id, start_date, end_date, limit = 100 } = req.query;

    const query = { ip_address };
    if (user_id) query.user_id = user_id;

    if (start_date || end_date) {
      query.timestamp = {};
      if (start_date) query.timestamp.$gte = new Date(start_date);
      if (end_date) query.timestamp.$lte = new Date(end_date);
    }

    const logs = await AccessLog.find(query)
      .populate('user_id', 'full_name email username')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: logs.length,
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching access logs by IP address',
      error: error.message
    });
  }
};

// Get access log statistics
const getAccessLogStatistics = async (req, res) => {
  try {
    const { start_date, end_date, user_id } = req.query;

    const query = {};
    if (user_id) query.user_id = user_id;
    if (start_date || end_date) {
      query.timestamp = {};
      if (start_date) query.timestamp.$gte = new Date(start_date);
      if (end_date) query.timestamp.$lte = new Date(end_date);
    }

    const logs = await AccessLog.find(query);

    const stats = {
      total_logs: logs.length,
      successful: logs.filter(l => l.success).length,
      failed: logs.filter(l => !l.success).length,
      by_action_type: {},
      by_resource_type: {},
      by_user: {},
      by_ip: {},
      success_rate: 0
    };

    logs.forEach(log => {
      // Count by action type
      if (!stats.by_action_type[log.action_type]) {
        stats.by_action_type[log.action_type] = {
          total: 0,
          successful: 0,
          failed: 0
        };
      }
      stats.by_action_type[log.action_type].total++;
      if (log.success) {
        stats.by_action_type[log.action_type].successful++;
      } else {
        stats.by_action_type[log.action_type].failed++;
      }

      // Count by resource type
      if (!stats.by_resource_type[log.resource_type]) {
        stats.by_resource_type[log.resource_type] = {
          total: 0,
          successful: 0,
          failed: 0
        };
      }
      stats.by_resource_type[log.resource_type].total++;
      if (log.success) {
        stats.by_resource_type[log.resource_type].successful++;
      } else {
        stats.by_resource_type[log.resource_type].failed++;
      }

      // Count by user
      const userId = log.user_id.toString();
      if (!stats.by_user[userId]) {
        stats.by_user[userId] = {
          total: 0,
          successful: 0,
          failed: 0
        };
      }
      stats.by_user[userId].total++;
      if (log.success) {
        stats.by_user[userId].successful++;
      } else {
        stats.by_user[userId].failed++;
      }

      // Count by IP address
      if (log.ip_address) {
        if (!stats.by_ip[log.ip_address]) {
          stats.by_ip[log.ip_address] = {
            total: 0,
            successful: 0,
            failed: 0
          };
        }
        stats.by_ip[log.ip_address].total++;
        if (log.success) {
          stats.by_ip[log.ip_address].successful++;
        } else {
          stats.by_ip[log.ip_address].failed++;
        }
      }
    });

    if (logs.length > 0) {
      stats.success_rate = (stats.successful / logs.length) * 100;
    }

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching access log statistics',
      error: error.message
    });
  }
};

// Get recent access logs
const getRecentAccessLogs = async (req, res) => {
  try {
    const { hours = 24, limit = 100 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setHours(cutoffDate.getHours() - parseInt(hours));

    const logs = await AccessLog.find({
      timestamp: { $gte: cutoffDate }
    })
      .populate('user_id', 'full_name email username')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: logs.length,
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent access logs',
      error: error.message
    });
  }
};

module.exports = {
  getAllAccessLogs,
  getAccessLogById,
  createAccessLog,
  updateAccessLog,
  deleteAccessLog,
  getAccessLogsByUser,
  getAccessLogsByResource,
  getFailedAccessAttempts,
  getAccessLogsByActionType,
  getAccessLogsByIP,
  getAccessLogStatistics,
  getRecentAccessLogs
};

