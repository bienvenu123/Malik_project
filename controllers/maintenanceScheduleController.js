const MaintenanceSchedule = require('../models/MaintenanceSchedule');
const Asset = require('../models/Asset');

// Get all maintenance schedules
const getAllMaintenanceSchedules = async (req, res) => {
  try {
    const {
      asset_id,
      assigned_to_user_id,
      maintenance_type,
      priority,
      status,
      overdue,
      upcoming_days,
      page = 1,
      limit = 10,
      sort = '-scheduled_date'
    } = req.query;

    const query = {};

    // Build query filters
    if (asset_id) query.asset_id = asset_id;
    if (assigned_to_user_id) query.assigned_to_user_id = assigned_to_user_id;
    if (maintenance_type) query.maintenance_type = maintenance_type;
    if (priority) query.priority = priority;
    if (status) query.status = status;

    // Filter for overdue schedules
    if (overdue === 'true') {
      query.$or = [
        { status: 'overdue' },
        { 
          status: 'pending',
          scheduled_date: { $lt: new Date() }
        }
      ];
    }

    // Filter for upcoming schedules within specified days
    if (upcoming_days) {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + parseInt(upcoming_days));
      query.scheduled_date = {
        $gte: new Date(),
        $lte: futureDate
      };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const schedules = await MaintenanceSchedule.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status current_location_id')
      .populate('assigned_to_user_id', 'full_name email username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await MaintenanceSchedule.countDocuments(query);

    res.status(200).json({
      success: true,
      count: schedules.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: schedules
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance schedules',
      error: error.message
    });
  }
};

// Get maintenance schedule by ID
const getMaintenanceScheduleById = async (req, res) => {
  try {
    const schedule = await MaintenanceSchedule.findById(req.params.id)
      .populate('asset_id', 'asset_tag asset_name asset_status current_location_id condition')
      .populate('assigned_to_user_id', 'full_name email username');
    
    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance schedule not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: schedule
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance schedule',
      error: error.message
    });
  }
};

// Create new maintenance schedule
const createMaintenanceSchedule = async (req, res) => {
  try {
    const {
      asset_id,
      maintenance_type,
      scheduled_date,
      frequency_days,
      last_maintenance_date,
      assigned_to_user_id,
      priority,
      status,
      estimated_cost
    } = req.body;

    // Validate asset exists
    const asset = await Asset.findById(asset_id);
    if (!asset) {
      return res.status(400).json({
        success: false,
        message: 'Asset not found'
      });
    }

    // Calculate next_maintenance_date if frequency_days is provided
    let nextMaintenanceDate = null;
    if (frequency_days > 0) {
      const baseDate = last_maintenance_date || scheduled_date;
      if (baseDate) {
        const nextDate = new Date(baseDate);
        nextDate.setDate(nextDate.getDate() + frequency_days);
        nextMaintenanceDate = nextDate;
      }
    }

    // Auto-set status to overdue if scheduled_date is in the past
    let scheduleStatus = status || 'pending';
    if (scheduleStatus === 'pending' && new Date(scheduled_date) < new Date()) {
      scheduleStatus = 'overdue';
    }

    const schedule = new MaintenanceSchedule({
      asset_id,
      maintenance_type,
      scheduled_date,
      frequency_days: frequency_days || 0,
      last_maintenance_date: last_maintenance_date || null,
      next_maintenance_date: nextMaintenanceDate,
      assigned_to_user_id: assigned_to_user_id || null,
      priority: priority || 'medium',
      status: scheduleStatus,
      estimated_cost: estimated_cost || 0
    });

    const savedSchedule = await schedule.save();
    
    const populatedSchedule = await MaintenanceSchedule.findById(savedSchedule._id)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('assigned_to_user_id', 'full_name email username');

    res.status(201).json({
      success: true,
      message: 'Maintenance schedule created successfully',
      data: populatedSchedule
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating maintenance schedule',
      error: error.message
    });
  }
};

// Update maintenance schedule
const updateMaintenanceSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Recalculate next_maintenance_date if frequency_days or last_maintenance_date is updated
    if (updateData.frequency_days !== undefined || updateData.last_maintenance_date !== undefined) {
      const currentSchedule = await MaintenanceSchedule.findById(id);
      if (!currentSchedule) {
        return res.status(404).json({
          success: false,
          message: 'Maintenance schedule not found'
        });
      }

      const frequency = updateData.frequency_days !== undefined ? updateData.frequency_days : currentSchedule.frequency_days;
      const lastMaintenance = updateData.last_maintenance_date !== undefined ? updateData.last_maintenance_date : currentSchedule.last_maintenance_date;

      if (frequency > 0) {
        const baseDate = lastMaintenance || currentSchedule.scheduled_date;
        if (baseDate) {
          const nextDate = new Date(baseDate);
          nextDate.setDate(nextDate.getDate() + frequency);
          updateData.next_maintenance_date = nextDate;
        }
      } else {
        updateData.next_maintenance_date = null;
      }
    }

    // Auto-update status to overdue if scheduled_date is updated to past date and status is pending
    if (updateData.scheduled_date && updateData.status === 'pending') {
      if (new Date(updateData.scheduled_date) < new Date()) {
        updateData.status = 'overdue';
      }
    }

    const schedule = await MaintenanceSchedule.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('assigned_to_user_id', 'full_name email username');

    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance schedule not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Maintenance schedule updated successfully',
      data: schedule
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating maintenance schedule',
      error: error.message
    });
  }
};

// Delete maintenance schedule
const deleteMaintenanceSchedule = async (req, res) => {
  try {
    const schedule = await MaintenanceSchedule.findByIdAndDelete(req.params.id);

    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance schedule not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Maintenance schedule deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting maintenance schedule',
      error: error.message
    });
  }
};

// Get maintenance schedules for a specific asset
const getMaintenanceSchedulesByAsset = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { status, maintenance_type } = req.query;

    const query = { asset_id };
    if (status) query.status = status;
    if (maintenance_type) query.maintenance_type = maintenance_type;

    const schedules = await MaintenanceSchedule.find(query)
      .populate('assigned_to_user_id', 'full_name email username')
      .sort({ scheduled_date: 1 });
    
    res.status(200).json({
      success: true,
      count: schedules.length,
      data: schedules
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance schedules by asset',
      error: error.message
    });
  }
};

// Get maintenance schedules assigned to a user
const getMaintenanceSchedulesByUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { status, priority } = req.query;

    const query = { assigned_to_user_id: user_id };
    if (status) query.status = status;
    if (priority) query.priority = priority;

    const schedules = await MaintenanceSchedule.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .sort({ scheduled_date: 1 });
    
    res.status(200).json({
      success: true,
      count: schedules.length,
      data: schedules
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance schedules by user',
      error: error.message
    });
  }
};

// Get overdue maintenance schedules
const getOverdueSchedules = async (req, res) => {
  try {
    const schedules = await MaintenanceSchedule.find({
      $or: [
        { status: 'overdue' },
        { 
          status: 'pending',
          scheduled_date: { $lt: new Date() }
        }
      ]
    })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('assigned_to_user_id', 'full_name email username')
      .sort({ scheduled_date: 1 });
    
    res.status(200).json({
      success: true,
      count: schedules.length,
      data: schedules
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching overdue schedules',
      error: error.message
    });
  }
};

// Get upcoming maintenance schedules
const getUpcomingSchedules = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + parseInt(days));

    const schedules = await MaintenanceSchedule.find({
      scheduled_date: {
        $gte: new Date(),
        $lte: futureDate
      },
      status: { $in: ['pending', 'in-progress'] }
    })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('assigned_to_user_id', 'full_name email username')
      .sort({ scheduled_date: 1 });
    
    res.status(200).json({
      success: true,
      count: schedules.length,
      data: schedules
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching upcoming schedules',
      error: error.message
    });
  }
};

// Mark maintenance as completed
const markMaintenanceCompleted = async (req, res) => {
  try {
    const { id } = req.params;
    const { actual_cost, notes } = req.body;

    const schedule = await MaintenanceSchedule.findById(id);
    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance schedule not found'
      });
    }

    const updateData = {
      status: 'completed',
      last_maintenance_date: new Date()
    };

    // Calculate next_maintenance_date if it's a recurring maintenance
    if (schedule.frequency_days > 0) {
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + schedule.frequency_days);
      updateData.next_maintenance_date = nextDate;
      
      // Create a new pending schedule for the next maintenance if recurring
      if (schedule.frequency_days > 0) {
        const newSchedule = new MaintenanceSchedule({
          asset_id: schedule.asset_id,
          maintenance_type: schedule.maintenance_type,
          scheduled_date: nextDate,
          frequency_days: schedule.frequency_days,
          assigned_to_user_id: schedule.assigned_to_user_id,
          priority: schedule.priority,
          status: 'pending',
          estimated_cost: schedule.estimated_cost
        });
        await newSchedule.save();
      }
    } else {
      updateData.next_maintenance_date = null;
    }

    const updatedSchedule = await MaintenanceSchedule.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('assigned_to_user_id', 'full_name email username');

    res.status(200).json({
      success: true,
      message: 'Maintenance marked as completed',
      data: updatedSchedule
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error marking maintenance as completed',
      error: error.message
    });
  }
};

// Update maintenance status
const updateMaintenanceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['pending', 'in-progress', 'completed', 'overdue'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: pending, in-progress, completed, overdue'
      });
    }

    const updateData = { status };

    // If marking as completed, update last_maintenance_date
    if (status === 'completed') {
      updateData.last_maintenance_date = new Date();
    }

    const schedule = await MaintenanceSchedule.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('assigned_to_user_id', 'full_name email username');

    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance schedule not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Status updated successfully',
      data: schedule
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating status',
      error: error.message
    });
  }
};

module.exports = {
  getAllMaintenanceSchedules,
  getMaintenanceScheduleById,
  createMaintenanceSchedule,
  updateMaintenanceSchedule,
  deleteMaintenanceSchedule,
  getMaintenanceSchedulesByAsset,
  getMaintenanceSchedulesByUser,
  getOverdueSchedules,
  getUpcomingSchedules,
  markMaintenanceCompleted,
  updateMaintenanceStatus
};

