const Category = require('../models/Category');

// Get all categories
const getAllCategories = async (req, res) => {
  try {
    const { asset_type_id } = req.query;
    const query = asset_type_id ? { asset_type_id } : {};

    const categories = await Category.find(query)
      .populate('asset_type_id', 'type_name description')
      .sort({ category_name: 1 });
    
    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching categories',
      error: error.message
    });
  }
};

// Get category by ID
const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id)
      .populate('asset_type_id', 'type_name description');
    
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: category
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching category',
      error: error.message
    });
  }
};

// Get category by name
const getCategoryByName = async (req, res) => {
  try {
    const category = await Category.findOne({ category_name: req.params.name })
      .populate('asset_type_id', 'type_name description');
    
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: category
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching category',
      error: error.message
    });
  }
};

// Create new category
const createCategory = async (req, res) => {
  try {
    const {
      asset_type_id,
      category_name,
      description,
      maintenance_frequency_days
    } = req.body;

    // Check if category with same name already exists for this asset type
    const existingCategory = await Category.findOne({
      asset_type_id,
      category_name
    });

    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: 'Category with this name already exists for this asset type'
      });
    }

    const category = new Category({
      asset_type_id,
      category_name,
      description,
      maintenance_frequency_days: maintenance_frequency_days !== undefined ? maintenance_frequency_days : 0
    });

    const savedCategory = await category.save();
    const populatedCategory = await Category.findById(savedCategory._id)
      .populate('asset_type_id', 'type_name description');
    
    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: populatedCategory
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating category',
      error: error.message
    });
  }
};

// Update category
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // If category_name or asset_type_id is being updated, check for duplicates
    if (updateData.category_name || updateData.asset_type_id) {
      const currentCategory = await Category.findById(id);
      if (!currentCategory) {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }

      const assetTypeId = updateData.asset_type_id || currentCategory.asset_type_id;
      const categoryName = updateData.category_name || currentCategory.category_name;

      const existingCategory = await Category.findOne({
        asset_type_id: assetTypeId,
        category_name: categoryName,
        _id: { $ne: id }
      });

      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: 'Category with this name already exists for this asset type'
        });
      }
    }

    const category = await Category.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_type_id', 'type_name description');

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating category',
      error: error.message
    });
  }
};

// Delete category
const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting category',
      error: error.message
    });
  }
};

// Get categories by asset type
const getCategoriesByAssetType = async (req, res) => {
  try {
    const categories = await Category.find({ asset_type_id: req.params.assetTypeId })
      .populate('asset_type_id', 'type_name description')
      .sort({ category_name: 1 });
    
    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching categories by asset type',
      error: error.message
    });
  }
};

// Update maintenance frequency
const updateMaintenanceFrequency = async (req, res) => {
  try {
    const { id } = req.params;
    const { maintenance_frequency_days } = req.body;

    if (maintenance_frequency_days === undefined || maintenance_frequency_days < 0) {
      return res.status(400).json({
        success: false,
        message: 'Maintenance frequency days must be a positive number'
      });
    }

    const category = await Category.findByIdAndUpdate(
      id,
      { $set: { maintenance_frequency_days } },
      { new: true, runValidators: true }
    )
      .populate('asset_type_id', 'type_name description');

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Maintenance frequency updated successfully',
      data: category
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating maintenance frequency',
      error: error.message
    });
  }
};

module.exports = {
  getAllCategories,
  getCategoryById,
  getCategoryByName,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoriesByAssetType,
  updateMaintenanceFrequency
};

