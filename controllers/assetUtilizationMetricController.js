const AssetUtilizationMetric = require('../models/AssetUtilizationMetric');
const Asset = require('../models/Asset');
const Department = require('../models/Department');

// Get all utilization metrics
const getAllUtilizationMetrics = async (req, res) => {
  try {
    const {
      asset_id,
      department_id,
      assigned_user_id,
      start_date,
      end_date,
      min_utilization_rate,
      max_utilization_rate,
      page = 1,
      limit = 10,
      sort = '-date'
    } = req.query;

    const query = {};

    // Build query filters
    if (asset_id) query.asset_id = asset_id;
    if (department_id) query.department_id = department_id;
    if (assigned_user_id) query.assigned_user_id = assigned_user_id;

    // Utilization rate range filter
    if (min_utilization_rate || max_utilization_rate) {
      query.utilization_rate = {};
      if (min_utilization_rate) query.utilization_rate.$gte = parseFloat(min_utilization_rate);
      if (max_utilization_rate) query.utilization_rate.$lte = parseFloat(max_utilization_rate);
    }

    // Date range filter
    if (start_date || end_date) {
      query.date = {};
      if (start_date) query.date.$gte = new Date(start_date);
      if (end_date) query.date.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const metrics = await AssetUtilizationMetric.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status asset_type_id')
      .populate('assigned_user_id', 'full_name email username')
      .populate('department_id', 'department_name')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AssetUtilizationMetric.countDocuments(query);

    res.status(200).json({
      success: true,
      count: metrics.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: metrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching utilization metrics',
      error: error.message
    });
  }
};

// Get utilization metric by ID
const getUtilizationMetricById = async (req, res) => {
  try {
    const metric = await AssetUtilizationMetric.findById(req.params.id)
      .populate('asset_id', 'asset_tag asset_name asset_status asset_type_id current_location_id')
      .populate('assigned_user_id', 'full_name email username')
      .populate('department_id', 'department_name location_id');
    
    if (!metric) {
      return res.status(404).json({
        success: false,
        message: 'Utilization metric not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: metric
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching utilization metric',
      error: error.message
    });
  }
};

// Create new utilization metric
const createUtilizationMetric = async (req, res) => {
  try {
    const {
      asset_id,
      date,
      usage_hours,
      idle_hours,
      utilization_rate,
      location_changes_count,
      assigned_user_id,
      department_id
    } = req.body;

    // Validate asset exists
    const asset = await Asset.findById(asset_id);
    if (!asset) {
      return res.status(400).json({
        success: false,
        message: 'Asset not found'
      });
    }

    // Validate department exists
    const department = await Department.findById(department_id);
    if (!department) {
      return res.status(400).json({
        success: false,
        message: 'Department not found'
      });
    }

    // Check if metric already exists for this asset and date
    const existingMetric = await AssetUtilizationMetric.findOne({
      asset_id,
      date: new Date(date)
    });

    if (existingMetric) {
      return res.status(400).json({
        success: false,
        message: 'Utilization metric already exists for this asset and date'
      });
    }

    // Calculate utilization_rate if not provided
    let calculatedUtilizationRate = utilization_rate;
    if (!calculatedUtilizationRate && usage_hours !== undefined && idle_hours !== undefined) {
      const totalHours = usage_hours + idle_hours;
      if (totalHours > 0) {
        calculatedUtilizationRate = (usage_hours / totalHours) * 100;
      }
    }

    const metric = new AssetUtilizationMetric({
      asset_id,
      date: new Date(date),
      usage_hours: usage_hours || 0,
      idle_hours: idle_hours || 0,
      utilization_rate: calculatedUtilizationRate || 0,
      location_changes_count: location_changes_count || 0,
      assigned_user_id: assigned_user_id || null,
      department_id
    });

    const savedMetric = await metric.save();
    
    const populatedMetric = await AssetUtilizationMetric.findById(savedMetric._id)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('assigned_user_id', 'full_name email username')
      .populate('department_id', 'department_name');

    res.status(201).json({
      success: true,
      message: 'Utilization metric created successfully',
      data: populatedMetric
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating utilization metric',
      error: error.message
    });
  }
};

// Update utilization metric
const updateUtilizationMetric = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Recalculate utilization_rate if usage_hours or idle_hours is updated
    if (updateData.usage_hours !== undefined || updateData.idle_hours !== undefined) {
      const currentMetric = await AssetUtilizationMetric.findById(id);
      if (!currentMetric) {
        return res.status(404).json({
          success: false,
          message: 'Utilization metric not found'
        });
      }

      const usageHours = updateData.usage_hours !== undefined ? updateData.usage_hours : currentMetric.usage_hours;
      const idleHours = updateData.idle_hours !== undefined ? updateData.idle_hours : currentMetric.idle_hours;
      const totalHours = usageHours + idleHours;

      if (totalHours > 0) {
        updateData.utilization_rate = (usageHours / totalHours) * 100;
      } else {
        updateData.utilization_rate = 0;
      }
    }

    const metric = await AssetUtilizationMetric.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('assigned_user_id', 'full_name email username')
      .populate('department_id', 'department_name');

    if (!metric) {
      return res.status(404).json({
        success: false,
        message: 'Utilization metric not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Utilization metric updated successfully',
      data: metric
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating utilization metric',
      error: error.message
    });
  }
};

// Delete utilization metric
const deleteUtilizationMetric = async (req, res) => {
  try {
    const metric = await AssetUtilizationMetric.findByIdAndDelete(req.params.id);

    if (!metric) {
      return res.status(404).json({
        success: false,
        message: 'Utilization metric not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Utilization metric deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting utilization metric',
      error: error.message
    });
  }
};

// Get utilization metrics by asset
const getUtilizationMetricsByAsset = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { start_date, end_date, limit = 100 } = req.query;

    const query = { asset_id };
    if (start_date || end_date) {
      query.date = {};
      if (start_date) query.date.$gte = new Date(start_date);
      if (end_date) query.date.$lte = new Date(end_date);
    }

    const metrics = await AssetUtilizationMetric.find(query)
      .populate('assigned_user_id', 'full_name email username')
      .populate('department_id', 'department_name')
      .sort({ date: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: metrics.length,
      data: metrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching utilization metrics by asset',
      error: error.message
    });
  }
};

// Get utilization metrics by department
const getUtilizationMetricsByDepartment = async (req, res) => {
  try {
    const { department_id } = req.params;
    const { start_date, end_date, min_utilization_rate } = req.query;

    const query = { department_id };
    if (start_date || end_date) {
      query.date = {};
      if (start_date) query.date.$gte = new Date(start_date);
      if (end_date) query.date.$lte = new Date(end_date);
    }
    if (min_utilization_rate) {
      query.utilization_rate = { $gte: parseFloat(min_utilization_rate) };
    }

    const metrics = await AssetUtilizationMetric.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('assigned_user_id', 'full_name email username')
      .sort({ date: -1 });
    
    res.status(200).json({
      success: true,
      count: metrics.length,
      data: metrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching utilization metrics by department',
      error: error.message
    });
  }
};

// Get utilization metrics by user
const getUtilizationMetricsByUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { start_date, end_date } = req.query;

    const query = { assigned_user_id: user_id };
    if (start_date || end_date) {
      query.date = {};
      if (start_date) query.date.$gte = new Date(start_date);
      if (end_date) query.date.$lte = new Date(end_date);
    }

    const metrics = await AssetUtilizationMetric.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('department_id', 'department_name')
      .sort({ date: -1 });
    
    res.status(200).json({
      success: true,
      count: metrics.length,
      data: metrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching utilization metrics by user',
      error: error.message
    });
  }
};

// Get utilization statistics
const getUtilizationStatistics = async (req, res) => {
  try {
    const { asset_id, department_id, start_date, end_date } = req.query;

    const query = {};
    if (asset_id) query.asset_id = asset_id;
    if (department_id) query.department_id = department_id;
    if (start_date || end_date) {
      query.date = {};
      if (start_date) query.date.$gte = new Date(start_date);
      if (end_date) query.date.$lte = new Date(end_date);
    }

    const metrics = await AssetUtilizationMetric.find(query)
      .populate('asset_id', 'asset_tag asset_name');

    const stats = {
      total_metrics: metrics.length,
      total_usage_hours: metrics.reduce((sum, m) => sum + (m.usage_hours || 0), 0),
      total_idle_hours: metrics.reduce((sum, m) => sum + (m.idle_hours || 0), 0),
      average_utilization_rate: 0,
      average_usage_hours: 0,
      average_idle_hours: 0,
      total_location_changes: metrics.reduce((sum, m) => sum + (m.location_changes_count || 0), 0),
      by_asset: {},
      by_department: {}
    };

    let totalUtilizationRate = 0;

    metrics.forEach(metric => {
      // Aggregate by asset
      const assetId = metric.asset_id._id.toString();
      if (!stats.by_asset[assetId]) {
        stats.by_asset[assetId] = {
          asset_name: metric.asset_id.asset_tag || metric.asset_id.asset_name,
          total_usage_hours: 0,
          total_idle_hours: 0,
          average_utilization_rate: 0,
          location_changes: 0,
          days_tracked: 0
        };
      }
      stats.by_asset[assetId].total_usage_hours += metric.usage_hours || 0;
      stats.by_asset[assetId].total_idle_hours += metric.idle_hours || 0;
      stats.by_asset[assetId].location_changes += metric.location_changes_count || 0;
      stats.by_asset[assetId].days_tracked++;

      // Aggregate by department
      const deptId = metric.department_id.toString();
      if (!stats.by_department[deptId]) {
        stats.by_department[deptId] = {
          total_usage_hours: 0,
          total_idle_hours: 0,
          average_utilization_rate: 0,
          asset_count: 0
        };
      }
      stats.by_department[deptId].total_usage_hours += metric.usage_hours || 0;
      stats.by_department[deptId].total_idle_hours += metric.idle_hours || 0;
      stats.by_department[deptId].asset_count++;

      totalUtilizationRate += metric.utilization_rate || 0;
    });

    if (metrics.length > 0) {
      stats.average_utilization_rate = totalUtilizationRate / metrics.length;
      stats.average_usage_hours = stats.total_usage_hours / metrics.length;
      stats.average_idle_hours = stats.total_idle_hours / metrics.length;

      // Calculate averages for assets
      Object.keys(stats.by_asset).forEach(assetId => {
        const asset = stats.by_asset[assetId];
        const totalHours = asset.total_usage_hours + asset.total_idle_hours;
        if (totalHours > 0) {
          asset.average_utilization_rate = (asset.total_usage_hours / totalHours) * 100;
        }
      });

      // Calculate averages for departments
      Object.keys(stats.by_department).forEach(deptId => {
        const dept = stats.by_department[deptId];
        const totalHours = dept.total_usage_hours + dept.total_idle_hours;
        if (totalHours > 0) {
          dept.average_utilization_rate = (dept.total_usage_hours / totalHours) * 100;
        }
      });
    }

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching utilization statistics',
      error: error.message
    });
  }
};

// Get low utilization assets
const getLowUtilizationAssets = async (req, res) => {
  try {
    const { max_utilization_rate = 30, start_date, end_date } = req.query;

    const query = {
      utilization_rate: { $lte: parseFloat(max_utilization_rate) }
    };

    if (start_date || end_date) {
      query.date = {};
      if (start_date) query.date.$gte = new Date(start_date);
      if (end_date) query.date.$lte = new Date(end_date);
    }

    const metrics = await AssetUtilizationMetric.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status asset_type_id')
      .populate('assigned_user_id', 'full_name email username')
      .populate('department_id', 'department_name')
      .sort({ utilization_rate: 1, date: -1 });
    
    res.status(200).json({
      success: true,
      count: metrics.length,
      data: metrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching low utilization assets',
      error: error.message
    });
  }
};

// Get recent utilization metrics
const getRecentUtilizationMetrics = async (req, res) => {
  try {
    const { days = 7, limit = 100 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const metrics = await AssetUtilizationMetric.find({
      date: { $gte: cutoffDate }
    })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('assigned_user_id', 'full_name email username')
      .populate('department_id', 'department_name')
      .sort({ date: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: metrics.length,
      data: metrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent utilization metrics',
      error: error.message
    });
  }
};

module.exports = {
  getAllUtilizationMetrics,
  getUtilizationMetricById,
  createUtilizationMetric,
  updateUtilizationMetric,
  deleteUtilizationMetric,
  getUtilizationMetricsByAsset,
  getUtilizationMetricsByDepartment,
  getUtilizationMetricsByUser,
  getUtilizationStatistics,
  getLowUtilizationAssets,
  getRecentUtilizationMetrics
};

