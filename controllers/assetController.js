const Asset = require('../models/Asset');

// Get all assets
const getAllAssets = async (req, res) => {
  try {
    const {
      status,
      assigned_to_user,
      assigned_to_department,
      location,
      asset_type,
      category,
      condition,
      acquisition_method,
      page = 1,
      limit = 10,
      sort = '-created_at'
    } = req.query;

    const query = {};

    // Build query filters
    if (status) query.asset_status = status;
    if (assigned_to_user) query.assigned_to_user_id = assigned_to_user;
    if (assigned_to_department) query.assigned_to_department_id = assigned_to_department;
    if (location) query.current_location_id = location;
    if (asset_type) query.asset_type_id = asset_type;
    if (category) query.category_id = category;
    if (condition) query.condition = condition;
    if (acquisition_method) query.acquisition_method = acquisition_method;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const assets = await Asset.find(query)
      .populate('asset_type_id', 'name')
      .populate('category_id', 'name')
      .populate('assigned_to_user_id', 'full_name email username')
      .populate('assigned_to_department_id', 'department_name')
      .populate('current_location_id', 'name address')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Asset.countDocuments(query);

    res.status(200).json({
      success: true,
      count: assets.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: assets
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching assets',
      error: error.message
    });
  }
};

// Get asset by ID
const getAssetById = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id)
      .populate('asset_type_id', 'name')
      .populate('category_id', 'name')
      .populate('assigned_to_user_id', 'full_name email username')
      .populate('assigned_to_department_id', 'department_name')
      .populate('current_location_id', 'name address city');
    
    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: asset
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching asset',
      error: error.message
    });
  }
};

// Get asset by tag
const getAssetByTag = async (req, res) => {
  try {
    const asset = await Asset.findOne({ asset_tag: req.params.tag.toUpperCase() })
      .populate('asset_type_id', 'name')
      .populate('category_id', 'name')
      .populate('assigned_to_user_id', 'full_name email username')
      .populate('assigned_to_department_id', 'department_name')
      .populate('current_location_id', 'name address city');
    
    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: asset
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching asset',
      error: error.message
    });
  }
};

// Create new asset
const createAsset = async (req, res) => {
  try {
    const assetData = req.body;

    // Normalize asset_tag to uppercase
    if (assetData.asset_tag) {
      assetData.asset_tag = assetData.asset_tag.toUpperCase();
    }

    // Check if asset tag already exists
    const existingAsset = await Asset.findOne({ asset_tag: assetData.asset_tag });

    if (existingAsset) {
      return res.status(400).json({
        success: false,
        message: 'Asset with this tag already exists'
      });
    }

    const asset = new Asset(assetData);
    const savedAsset = await asset.save();
    
    const populatedAsset = await Asset.findById(savedAsset._id)
      .populate('asset_type_id', 'name')
      .populate('category_id', 'name')
      .populate('assigned_to_user_id', 'full_name email username')
      .populate('assigned_to_department_id', 'department_name')
      .populate('current_location_id', 'name address');

    res.status(201).json({
      success: true,
      message: 'Asset created successfully',
      data: populatedAsset
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating asset',
      error: error.message
    });
  }
};

// Update asset
const updateAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Normalize asset_tag to uppercase if provided
    if (updateData.asset_tag) {
      updateData.asset_tag = updateData.asset_tag.toUpperCase();
      
      // Check if new tag conflicts with existing asset
      const existingAsset = await Asset.findOne({ 
        asset_tag: updateData.asset_tag,
        _id: { $ne: id }
      });

      if (existingAsset) {
        return res.status(400).json({
          success: false,
          message: 'Asset tag already exists'
        });
      }
    }

    const asset = await Asset.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_type_id', 'name')
      .populate('category_id', 'name')
      .populate('assigned_to_user_id', 'full_name email username')
      .populate('assigned_to_department_id', 'department_name')
      .populate('current_location_id', 'name address');

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Asset updated successfully',
      data: asset
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating asset',
      error: error.message
    });
  }
};

// Delete asset
const deleteAsset = async (req, res) => {
  try {
    const asset = await Asset.findByIdAndDelete(req.params.id);

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Asset deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting asset',
      error: error.message
    });
  }
};

// Assign asset to user
const assignAssetToUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, department_id } = req.body;

    const updateData = {};
    if (user_id) updateData.assigned_to_user_id = user_id;
    if (department_id) updateData.assigned_to_department_id = department_id;

    const asset = await Asset.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('assigned_to_user_id', 'full_name email username')
      .populate('assigned_to_department_id', 'department_name');

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Asset assigned successfully',
      data: asset
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error assigning asset',
      error: error.message
    });
  }
};

// Unassign asset
const unassignAsset = async (req, res) => {
  try {
    const asset = await Asset.findByIdAndUpdate(
      req.params.id,
      { 
        $set: { 
          assigned_to_user_id: null,
          assigned_to_department_id: null
        }
      },
      { new: true }
    );

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Asset unassigned successfully',
      data: asset
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error unassigning asset',
      error: error.message
    });
  }
};

// Update asset status
const updateAssetStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { asset_status } = req.body;

    if (!asset_status || !['active', 'inactive', 'maintenance', 'retired', 'lost', 'stolen'].includes(asset_status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid asset status'
      });
    }

    const asset = await Asset.findByIdAndUpdate(
      id,
      { $set: { asset_status } },
      { new: true, runValidators: true }
    )
      .populate('asset_type_id', 'name')
      .populate('category_id', 'name')
      .populate('assigned_to_user_id', 'full_name email username')
      .populate('assigned_to_department_id', 'department_name');

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Asset status updated successfully',
      data: asset
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating asset status',
      error: error.message
    });
  }
};

// Get assets by status
const getAssetsByStatus = async (req, res) => {
  try {
    const assets = await Asset.find({ asset_status: req.params.status })
      .populate('asset_type_id', 'name')
      .populate('category_id', 'name')
      .populate('assigned_to_user_id', 'full_name email username')
      .populate('assigned_to_department_id', 'department_name')
      .populate('current_location_id', 'name address');
    
    res.status(200).json({
      success: true,
      count: assets.length,
      data: assets
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching assets by status',
      error: error.message
    });
  }
};

// Get assets assigned to user
const getAssetsByUser = async (req, res) => {
  try {
    const assets = await Asset.find({ assigned_to_user_id: req.params.userId })
      .populate('asset_type_id', 'name')
      .populate('category_id', 'name')
      .populate('assigned_to_department_id', 'department_name')
      .populate('current_location_id', 'name address');
    
    res.status(200).json({
      success: true,
      count: assets.length,
      data: assets
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching assets by user',
      error: error.message
    });
  }
};

// Get assets assigned to department
const getAssetsByDepartment = async (req, res) => {
  try {
    const assets = await Asset.find({ assigned_to_department_id: req.params.departmentId })
      .populate('asset_type_id', 'name')
      .populate('category_id', 'name')
      .populate('assigned_to_user_id', 'full_name email username')
      .populate('current_location_id', 'name address');
    
    res.status(200).json({
      success: true,
      count: assets.length,
      data: assets
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching assets by department',
      error: error.message
    });
  }
};

// Get assets expiring warranty soon
const getAssetsExpiringWarranty = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + days);

    const assets = await Asset.find({
      warranty_expiry_date: {
        $gte: new Date(),
        $lte: expiryDate
      }
    })
      .populate('asset_type_id', 'name')
      .populate('category_id', 'name')
      .populate('assigned_to_user_id', 'full_name email username')
      .populate('assigned_to_department_id', 'department_name')
      .populate('current_location_id', 'name address')
      .sort({ warranty_expiry_date: 1 });
    
    res.status(200).json({
      success: true,
      count: assets.length,
      data: assets
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching assets with expiring warranty',
      error: error.message
    });
  }
};

module.exports = {
  getAllAssets,
  getAssetById,
  getAssetByTag,
  createAsset,
  updateAsset,
  deleteAsset,
  assignAssetToUser,
  unassignAsset,
  updateAssetStatus,
  getAssetsByStatus,
  getAssetsByUser,
  getAssetsByDepartment,
  getAssetsExpiringWarranty
};

