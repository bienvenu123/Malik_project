const MaintenanceHistory = require('../models/MaintenanceHistory');
const Asset = require('../models/Asset');
const MaintenanceSchedule = require('../models/MaintenanceSchedule');

// Get all maintenance history records
const getAllMaintenanceHistory = async (req, res) => {
  try {
    const {
      asset_id,
      schedule_id,
      performed_by_user_id,
      maintenance_type,
      outcome,
      start_date,
      end_date,
      page = 1,
      limit = 10,
      sort = '-maintenance_date'
    } = req.query;

    const query = {};

    // Build query filters
    if (asset_id) query.asset_id = asset_id;
    if (schedule_id) query.schedule_id = schedule_id;
    if (performed_by_user_id) query.performed_by_user_id = performed_by_user_id;
    if (maintenance_type) query.maintenance_type = maintenance_type;
    if (outcome) query.outcome = outcome;

    // Date range filter
    if (start_date || end_date) {
      query.maintenance_date = {};
      if (start_date) query.maintenance_date.$gte = new Date(start_date);
      if (end_date) query.maintenance_date.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const history = await MaintenanceHistory.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('schedule_id', 'maintenance_type scheduled_date priority')
      .populate('performed_by_user_id', 'full_name email username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await MaintenanceHistory.countDocuments(query);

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
      message: 'Error fetching maintenance history',
      error: error.message
    });
  }
};

// Get maintenance history by ID
const getMaintenanceHistoryById = async (req, res) => {
  try {
    const history = await MaintenanceHistory.findById(req.params.id)
      .populate('asset_id', 'asset_tag asset_name asset_status condition current_location_id')
      .populate('schedule_id', 'maintenance_type scheduled_date priority status')
      .populate('performed_by_user_id', 'full_name email username');
    
    if (!history) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance history record not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance history',
      error: error.message
    });
  }
};

// Create new maintenance history record
const createMaintenanceHistory = async (req, res) => {
  try {
    const {
      asset_id,
      schedule_id,
      maintenance_type,
      performed_by_user_id,
      maintenance_date,
      description,
      cost,
      downtime_hours,
      parts_replaced,
      outcome,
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

    // Validate schedule exists if provided
    if (schedule_id) {
      const schedule = await MaintenanceSchedule.findById(schedule_id);
      if (!schedule) {
        return res.status(400).json({
          success: false,
          message: 'Maintenance schedule not found'
        });
      }
    }

    const history = new MaintenanceHistory({
      asset_id,
      schedule_id: schedule_id || null,
      maintenance_type,
      performed_by_user_id,
      maintenance_date: maintenance_date || new Date(),
      description,
      cost: cost || 0,
      downtime_hours: downtime_hours || 0,
      parts_replaced: parts_replaced || [],
      outcome: outcome || 'success',
      notes
    });

    const savedHistory = await history.save();
    
    // If linked to a schedule, update the schedule status
    if (schedule_id) {
      await MaintenanceSchedule.findByIdAndUpdate(schedule_id, {
        status: 'completed',
        last_maintenance_date: savedHistory.maintenance_date
      });
    }

    const populatedHistory = await MaintenanceHistory.findById(savedHistory._id)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('schedule_id', 'maintenance_type scheduled_date priority')
      .populate('performed_by_user_id', 'full_name email username');

    res.status(201).json({
      success: true,
      message: 'Maintenance history record created successfully',
      data: populatedHistory
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating maintenance history',
      error: error.message
    });
  }
};

// Update maintenance history record
const updateMaintenanceHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const history = await MaintenanceHistory.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('schedule_id', 'maintenance_type scheduled_date priority')
      .populate('performed_by_user_id', 'full_name email username');

    if (!history) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance history record not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Maintenance history record updated successfully',
      data: history
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating maintenance history',
      error: error.message
    });
  }
};

// Delete maintenance history record
const deleteMaintenanceHistory = async (req, res) => {
  try {
    const history = await MaintenanceHistory.findByIdAndDelete(req.params.id);

    if (!history) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance history record not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Maintenance history record deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting maintenance history',
      error: error.message
    });
  }
};

// Get maintenance history for a specific asset
const getMaintenanceHistoryByAsset = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { maintenance_type, outcome, limit = 50 } = req.query;

    const query = { asset_id };
    if (maintenance_type) query.maintenance_type = maintenance_type;
    if (outcome) query.outcome = outcome;

    const history = await MaintenanceHistory.find(query)
      .populate('schedule_id', 'maintenance_type scheduled_date priority')
      .populate('performed_by_user_id', 'full_name email username')
      .sort({ maintenance_date: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance history by asset',
      error: error.message
    });
  }
};

// Get maintenance history by user
const getMaintenanceHistoryByUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { start_date, end_date, outcome } = req.query;

    const query = { performed_by_user_id: user_id };
    if (outcome) query.outcome = outcome;

    if (start_date || end_date) {
      query.maintenance_date = {};
      if (start_date) query.maintenance_date.$gte = new Date(start_date);
      if (end_date) query.maintenance_date.$lte = new Date(end_date);
    }

    const history = await MaintenanceHistory.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('schedule_id', 'maintenance_type scheduled_date priority')
      .sort({ maintenance_date: -1 });
    
    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance history by user',
      error: error.message
    });
  }
};

// Get maintenance history by schedule
const getMaintenanceHistoryBySchedule = async (req, res) => {
  try {
    const { schedule_id } = req.params;

    const history = await MaintenanceHistory.find({ schedule_id })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('performed_by_user_id', 'full_name email username')
      .sort({ maintenance_date: -1 });
    
    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance history by schedule',
      error: error.message
    });
  }
};

// Get maintenance statistics for an asset
const getMaintenanceStatistics = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { start_date, end_date } = req.query;

    const query = { asset_id };
    if (start_date || end_date) {
      query.maintenance_date = {};
      if (start_date) query.maintenance_date.$gte = new Date(start_date);
      if (end_date) query.maintenance_date.$lte = new Date(end_date);
    }

    const history = await MaintenanceHistory.find(query);

    const stats = {
      total_maintenances: history.length,
      total_cost: history.reduce((sum, h) => sum + (h.cost || 0), 0),
      total_downtime_hours: history.reduce((sum, h) => sum + (h.downtime_hours || 0), 0),
      by_type: {},
      by_outcome: {
        success: 0,
        partial: 0,
        failed: 0
      },
      average_cost: 0,
      average_downtime: 0
    };

    history.forEach(record => {
      // Count by type
      stats.by_type[record.maintenance_type] = (stats.by_type[record.maintenance_type] || 0) + 1;
      
      // Count by outcome
      if (stats.by_outcome[record.outcome] !== undefined) {
        stats.by_outcome[record.outcome]++;
      }
    });

    if (history.length > 0) {
      stats.average_cost = stats.total_cost / history.length;
      stats.average_downtime = stats.total_downtime_hours / history.length;
    }

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance statistics',
      error: error.message
    });
  }
};

// Get failed maintenance records
const getFailedMaintenances = async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const query = { outcome: 'failed' };
    if (start_date || end_date) {
      query.maintenance_date = {};
      if (start_date) query.maintenance_date.$gte = new Date(start_date);
      if (end_date) query.maintenance_date.$lte = new Date(end_date);
    }

    const history = await MaintenanceHistory.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('performed_by_user_id', 'full_name email username')
      .populate('schedule_id', 'maintenance_type scheduled_date priority')
      .sort({ maintenance_date: -1 });
    
    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching failed maintenances',
      error: error.message
    });
  }
};

// Get recent maintenance history
const getRecentMaintenanceHistory = async (req, res) => {
  try {
    const { days = 30, limit = 50 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const history = await MaintenanceHistory.find({
      maintenance_date: { $gte: cutoffDate }
    })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('performed_by_user_id', 'full_name email username')
      .populate('schedule_id', 'maintenance_type scheduled_date priority')
      .sort({ maintenance_date: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent maintenance history',
      error: error.message
    });
  }
};

module.exports = {
  getAllMaintenanceHistory,
  getMaintenanceHistoryById,
  createMaintenanceHistory,
  updateMaintenanceHistory,
  deleteMaintenanceHistory,
  getMaintenanceHistoryByAsset,
  getMaintenanceHistoryByUser,
  getMaintenanceHistoryBySchedule,
  getMaintenanceStatistics,
  getFailedMaintenances,
  getRecentMaintenanceHistory
};

