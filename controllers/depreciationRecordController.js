const DepreciationRecord = require('../models/DepreciationRecord');
const Asset = require('../models/Asset');

// Get all depreciation records
const getAllDepreciationRecords = async (req, res) => {
  try {
    const {
      asset_id,
      depreciation_method,
      start_date,
      end_date,
      min_current_value,
      max_current_value,
      page = 1,
      limit = 10,
      sort = '-calculation_date'
    } = req.query;

    const query = {};

    // Build query filters
    if (asset_id) query.asset_id = asset_id;
    if (depreciation_method) query.depreciation_method = depreciation_method;

    // Current value range filter
    if (min_current_value || max_current_value) {
      query.current_value = {};
      if (min_current_value) query.current_value.$gte = parseFloat(min_current_value);
      if (max_current_value) query.current_value.$lte = parseFloat(max_current_value);
    }

    // Date range filter
    if (start_date || end_date) {
      query.calculation_date = {};
      if (start_date) query.calculation_date.$gte = new Date(start_date);
      if (end_date) query.calculation_date.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const records = await DepreciationRecord.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status purchase_cost current_value')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await DepreciationRecord.countDocuments(query);

    res.status(200).json({
      success: true,
      count: records.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: records
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching depreciation records',
      error: error.message
    });
  }
};

// Get depreciation record by ID
const getDepreciationRecordById = async (req, res) => {
  try {
    const record = await DepreciationRecord.findById(req.params.id)
      .populate('asset_id', 'asset_tag asset_name asset_status purchase_cost current_value purchase_date');
    
    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Depreciation record not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: record
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching depreciation record',
      error: error.message
    });
  }
};

// Create new depreciation record
const createDepreciationRecord = async (req, res) => {
  try {
    const {
      asset_id,
      calculation_date,
      original_value,
      current_value,
      accumulated_depreciation,
      remaining_useful_life_months,
      depreciation_method
    } = req.body;

    // Validate asset exists
    const asset = await Asset.findById(asset_id);
    if (!asset) {
      return res.status(400).json({
        success: false,
        message: 'Asset not found'
      });
    }

    // Validate values
    if (original_value < 0 || current_value < 0 || accumulated_depreciation < 0) {
      return res.status(400).json({
        success: false,
        message: 'Values cannot be negative'
      });
    }

    if (remaining_useful_life_months < 0) {
      return res.status(400).json({
        success: false,
        message: 'Remaining useful life cannot be negative'
      });
    }

    const record = new DepreciationRecord({
      asset_id,
      calculation_date: calculation_date ? new Date(calculation_date) : new Date(),
      original_value,
      current_value,
      accumulated_depreciation,
      remaining_useful_life_months,
      depreciation_method: depreciation_method || 'straight_line'
    });

    const savedRecord = await record.save();
    
    // Update asset's current_value if needed
    if (asset.current_value !== current_value) {
      await Asset.findByIdAndUpdate(asset_id, {
        current_value: current_value
      });
    }

    const populatedRecord = await DepreciationRecord.findById(savedRecord._id)
      .populate('asset_id', 'asset_tag asset_name asset_status');

    res.status(201).json({
      success: true,
      message: 'Depreciation record created successfully',
      data: populatedRecord
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating depreciation record',
      error: error.message
    });
  }
};

// Update depreciation record
const updateDepreciationRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Convert calculation_date to Date if provided
    if (updateData.calculation_date) {
      updateData.calculation_date = new Date(updateData.calculation_date);
    }

    const record = await DepreciationRecord.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status');

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Depreciation record not found'
      });
    }

    // Update asset's current_value if it was changed
    if (updateData.current_value !== undefined) {
      await Asset.findByIdAndUpdate(record.asset_id, {
        current_value: updateData.current_value
      });
    }

    res.status(200).json({
      success: true,
      message: 'Depreciation record updated successfully',
      data: record
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating depreciation record',
      error: error.message
    });
  }
};

// Delete depreciation record
const deleteDepreciationRecord = async (req, res) => {
  try {
    const record = await DepreciationRecord.findByIdAndDelete(req.params.id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Depreciation record not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Depreciation record deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting depreciation record',
      error: error.message
    });
  }
};

// Get depreciation records by asset
const getDepreciationRecordsByAsset = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { start_date, end_date, limit = 100 } = req.query;

    const query = { asset_id };
    if (start_date || end_date) {
      query.calculation_date = {};
      if (start_date) query.calculation_date.$gte = new Date(start_date);
      if (end_date) query.calculation_date.$lte = new Date(end_date);
    }

    const records = await DepreciationRecord.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .sort({ calculation_date: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: records.length,
      data: records
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching depreciation records by asset',
      error: error.message
    });
  }
};

// Get latest depreciation record for an asset
const getLatestDepreciationRecord = async (req, res) => {
  try {
    const { asset_id } = req.params;

    const record = await DepreciationRecord.findOne({ asset_id })
      .populate('asset_id', 'asset_tag asset_name asset_status purchase_cost current_value')
      .sort({ calculation_date: -1 });
    
    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'No depreciation record found for this asset'
      });
    }
    
    res.status(200).json({
      success: true,
      data: record
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching latest depreciation record',
      error: error.message
    });
  }
};

// Get depreciation records by method
const getDepreciationRecordsByMethod = async (req, res) => {
  try {
    const { method } = req.params;
    const { start_date, end_date } = req.query;

    const query = { depreciation_method: method };
    if (start_date || end_date) {
      query.calculation_date = {};
      if (start_date) query.calculation_date.$gte = new Date(start_date);
      if (end_date) query.calculation_date.$lte = new Date(end_date);
    }

    const records = await DepreciationRecord.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .sort({ calculation_date: -1 });
    
    res.status(200).json({
      success: true,
      count: records.length,
      data: records
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching depreciation records by method',
      error: error.message
    });
  }
};

// Get assets with low remaining useful life
const getAssetsWithLowRemainingLife = async (req, res) => {
  try {
    const { max_months = 6, limit = 50 } = req.query;

    // Get latest record for each asset
    const allRecords = await DepreciationRecord.find()
      .populate('asset_id', 'asset_tag asset_name asset_status asset_type_id')
      .sort({ asset_id: 1, calculation_date: -1 });

    // Get latest record per asset
    const latestRecords = {};
    allRecords.forEach(record => {
      const assetId = record.asset_id._id.toString();
      if (!latestRecords[assetId]) {
        latestRecords[assetId] = record;
      }
    });

    // Filter by remaining useful life
    const filteredRecords = Object.values(latestRecords)
      .filter(record => record.remaining_useful_life_months <= parseInt(max_months))
      .sort((a, b) => a.remaining_useful_life_months - b.remaining_useful_life_months)
      .slice(0, parseInt(limit));

    res.status(200).json({
      success: true,
      count: filteredRecords.length,
      data: filteredRecords
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching assets with low remaining life',
      error: error.message
    });
  }
};

// Get depreciation statistics
const getDepreciationStatistics = async (req, res) => {
  try {
    const { start_date, end_date, asset_id } = req.query;

    const query = {};
    if (asset_id) query.asset_id = asset_id;
    if (start_date || end_date) {
      query.calculation_date = {};
      if (start_date) query.calculation_date.$gte = new Date(start_date);
      if (end_date) query.calculation_date.$lte = new Date(end_date);
    }

    const records = await DepreciationRecord.find(query)
      .populate('asset_id', 'asset_tag asset_name');

    // Get latest record for each asset
    const latestRecords = {};
    records.forEach(record => {
      const assetId = record.asset_id._id.toString();
      if (!latestRecords[assetId] || 
          record.calculation_date > latestRecords[assetId].calculation_date) {
        latestRecords[assetId] = record;
      }
    });

    const stats = {
      total_records: records.length,
      total_assets: Object.keys(latestRecords).length,
      total_original_value: 0,
      total_current_value: 0,
      total_accumulated_depreciation: 0,
      average_depreciation_rate: 0,
      by_method: {
        straight_line: {
          count: 0,
          total_original_value: 0,
          total_current_value: 0,
          total_accumulated_depreciation: 0
        },
        declining_balance: {
          count: 0,
          total_original_value: 0,
          total_current_value: 0,
          total_accumulated_depreciation: 0
        }
      },
      assets_fully_depreciated: 0,
      average_remaining_life_months: 0
    };

    let totalRemainingLife = 0;
    let fullyDepreciatedCount = 0;

    Object.values(latestRecords).forEach(record => {
      stats.total_original_value += record.original_value || 0;
      stats.total_current_value += record.current_value || 0;
      stats.total_accumulated_depreciation += record.accumulated_depreciation || 0;

      // Count by method
      const method = record.depreciation_method;
      if (stats.by_method[method]) {
        stats.by_method[method].count++;
        stats.by_method[method].total_original_value += record.original_value || 0;
        stats.by_method[method].total_current_value += record.current_value || 0;
        stats.by_method[method].total_accumulated_depreciation += record.accumulated_depreciation || 0;
      }

      // Count fully depreciated assets
      if (record.current_value <= 0 || record.remaining_useful_life_months <= 0) {
        fullyDepreciatedCount++;
      }

      totalRemainingLife += record.remaining_useful_life_months || 0;
    });

    if (stats.total_original_value > 0) {
      stats.average_depreciation_rate = (stats.total_accumulated_depreciation / stats.total_original_value) * 100;
    }

    if (Object.keys(latestRecords).length > 0) {
      stats.average_remaining_life_months = totalRemainingLife / Object.keys(latestRecords).length;
    }

    stats.assets_fully_depreciated = fullyDepreciatedCount;

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching depreciation statistics',
      error: error.message
    });
  }
};

// Get recent depreciation records
const getRecentDepreciationRecords = async (req, res) => {
  try {
    const { days = 30, limit = 100 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const records = await DepreciationRecord.find({
      calculation_date: { $gte: cutoffDate }
    })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .sort({ calculation_date: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: records.length,
      data: records
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent depreciation records',
      error: error.message
    });
  }
};

module.exports = {
  getAllDepreciationRecords,
  getDepreciationRecordById,
  createDepreciationRecord,
  updateDepreciationRecord,
  deleteDepreciationRecord,
  getDepreciationRecordsByAsset,
  getLatestDepreciationRecord,
  getDepreciationRecordsByMethod,
  getAssetsWithLowRemainingLife,
  getDepreciationStatistics,
  getRecentDepreciationRecords
};

