const AssetType = require('../models/AssetType');

// Get all asset types
const getAllAssetTypes = async (req, res) => {
  try {
    const assetTypes = await AssetType.find().sort({ created_at: -1 });
    
    res.status(200).json({
      success: true,
      count: assetTypes.length,
      data: assetTypes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching asset types',
      error: error.message
    });
  }
};

// Get asset type by ID
const getAssetTypeById = async (req, res) => {
  try {
    const assetType = await AssetType.findById(req.params.id);
    
    if (!assetType) {
      return res.status(404).json({
        success: false,
        message: 'Asset type not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: assetType
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching asset type',
      error: error.message
    });
  }
};

// Get asset type by name
const getAssetTypeByName = async (req, res) => {
  try {
    const assetType = await AssetType.findOne({ type_name: req.params.name });
    
    if (!assetType) {
      return res.status(404).json({
        success: false,
        message: 'Asset type not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: assetType
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching asset type',
      error: error.message
    });
  }
};

// Create new asset type
const createAssetType = async (req, res) => {
  try {
    const {
      type_name,
      description,
      requires_maintenance,
      default_depreciation_rate
    } = req.body;

    // Check if asset type already exists
    const existingAssetType = await AssetType.findOne({ type_name });

    if (existingAssetType) {
      return res.status(400).json({
        success: false,
        message: 'Asset type with this name already exists'
      });
    }

    const assetType = new AssetType({
      type_name,
      description,
      requires_maintenance: requires_maintenance !== undefined ? requires_maintenance : false,
      default_depreciation_rate: default_depreciation_rate !== undefined ? default_depreciation_rate : 0
    });

    const savedAssetType = await assetType.save();
    
    res.status(201).json({
      success: true,
      message: 'Asset type created successfully',
      data: savedAssetType
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating asset type',
      error: error.message
    });
  }
};

// Update asset type
const updateAssetType = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const assetType = await AssetType.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!assetType) {
      return res.status(404).json({
        success: false,
        message: 'Asset type not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Asset type updated successfully',
      data: assetType
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating asset type',
      error: error.message
    });
  }
};

// Delete asset type
const deleteAssetType = async (req, res) => {
  try {
    const assetType = await AssetType.findByIdAndDelete(req.params.id);

    if (!assetType) {
      return res.status(404).json({
        success: false,
        message: 'Asset type not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Asset type deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting asset type',
      error: error.message
    });
  }
};

// Get asset types that require maintenance
const getAssetTypesRequiringMaintenance = async (req, res) => {
  try {
    const assetTypes = await AssetType.find({ requires_maintenance: true })
      .sort({ type_name: 1 });
    
    res.status(200).json({
      success: true,
      count: assetTypes.length,
      data: assetTypes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching asset types requiring maintenance',
      error: error.message
    });
  }
};

// Update default depreciation rate
const updateDefaultDepreciationRate = async (req, res) => {
  try {
    const { id } = req.params;
    const { default_depreciation_rate } = req.body;

    if (default_depreciation_rate === undefined || default_depreciation_rate < 0 || default_depreciation_rate > 100) {
      return res.status(400).json({
        success: false,
        message: 'Default depreciation rate must be between 0 and 100'
      });
    }

    const assetType = await AssetType.findByIdAndUpdate(
      id,
      { $set: { default_depreciation_rate } },
      { new: true, runValidators: true }
    );

    if (!assetType) {
      return res.status(404).json({
        success: false,
        message: 'Asset type not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Default depreciation rate updated successfully',
      data: assetType
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating default depreciation rate',
      error: error.message
    });
  }
};

module.exports = {
  getAllAssetTypes,
  getAssetTypeById,
  getAssetTypeByName,
  createAssetType,
  updateAssetType,
  deleteAssetType,
  getAssetTypesRequiringMaintenance,
  updateDefaultDepreciationRate
};

