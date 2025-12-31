const SystemSetting = require('../models/SystemSetting');
const User = require('../models/User');

// Get all system settings
const getAllSystemSettings = async (req, res) => {
  try {
    const {
      setting_type,
      search,
      page = 1,
      limit = 10,
      sort = 'setting_key'
    } = req.query;

    const query = {};

    // Build query filters
    if (setting_type) query.setting_type = setting_type;
    if (search) {
      query.$or = [
        { setting_key: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const settings = await SystemSetting.find(query)
      .populate('updated_by_user_id', 'full_name email username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await SystemSetting.countDocuments(query);

    res.status(200).json({
      success: true,
      count: settings.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching system settings',
      error: error.message
    });
  }
};

// Get system setting by ID
const getSystemSettingById = async (req, res) => {
  try {
    const setting = await SystemSetting.findById(req.params.id)
      .populate('updated_by_user_id', 'full_name email username role_id');
    
    if (!setting) {
      return res.status(404).json({
        success: false,
        message: 'System setting not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: setting
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching system setting',
      error: error.message
    });
  }
};

// Get system setting by key
const getSystemSettingByKey = async (req, res) => {
  try {
    const setting = await SystemSetting.findOne({ 
      setting_key: req.params.key.toLowerCase() 
    })
      .populate('updated_by_user_id', 'full_name email username');
    
    if (!setting) {
      return res.status(404).json({
        success: false,
        message: 'System setting not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: setting
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching system setting',
      error: error.message
    });
  }
};

// Create new system setting
const createSystemSetting = async (req, res) => {
  try {
    const {
      setting_key,
      setting_value,
      setting_type,
      description,
      updated_by_user_id
    } = req.body;

    // Validate updated_by_user if provided
    if (updated_by_user_id) {
      const user = await User.findById(updated_by_user_id);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'User not found'
        });
      }
    }

    // Check if setting already exists
    const existingSetting = await SystemSetting.findOne({ 
      setting_key: setting_key.toLowerCase() 
    });

    if (existingSetting) {
      return res.status(400).json({
        success: false,
        message: 'System setting with this key already exists'
      });
    }

    const setting = new SystemSetting({
      setting_key: setting_key.toLowerCase(),
      setting_value,
      setting_type: setting_type || 'string',
      description: description || null,
      updated_by_user_id: updated_by_user_id || null
    });

    const savedSetting = await setting.save();
    
    const populatedSetting = await SystemSetting.findById(savedSetting._id)
      .populate('updated_by_user_id', 'full_name email username');

    res.status(201).json({
      success: true,
      message: 'System setting created successfully',
      data: populatedSetting
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating system setting',
      error: error.message
    });
  }
};

// Update system setting
const updateSystemSetting = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Validate updated_by_user if provided
    if (updateData.updated_by_user_id) {
      const user = await User.findById(updateData.updated_by_user_id);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'User not found'
        });
      }
    }

    // Normalize setting_key to lowercase if provided
    if (updateData.setting_key) {
      updateData.setting_key = updateData.setting_key.toLowerCase();
      
      // Check if new key conflicts with existing setting
      const existingSetting = await SystemSetting.findOne({
        setting_key: updateData.setting_key,
        _id: { $ne: id }
      });

      if (existingSetting) {
        return res.status(400).json({
          success: false,
          message: 'System setting with this key already exists'
        });
      }
    }

    const setting = await SystemSetting.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('updated_by_user_id', 'full_name email username');

    if (!setting) {
      return res.status(404).json({
        success: false,
        message: 'System setting not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'System setting updated successfully',
      data: setting
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating system setting',
      error: error.message
    });
  }
};

// Update system setting by key
const updateSystemSettingByKey = async (req, res) => {
  try {
    const { key } = req.params;
    const { setting_value, updated_by_user_id, description } = req.body;

    // Validate updated_by_user if provided
    if (updated_by_user_id) {
      const user = await User.findById(updated_by_user_id);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'User not found'
        });
      }
    }

    const updateData = {};
    if (setting_value !== undefined) updateData.setting_value = setting_value;
    if (updated_by_user_id !== undefined) updateData.updated_by_user_id = updated_by_user_id;
    if (description !== undefined) updateData.description = description;

    const setting = await SystemSetting.findOneAndUpdate(
      { setting_key: key.toLowerCase() },
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('updated_by_user_id', 'full_name email username');

    if (!setting) {
      return res.status(404).json({
        success: false,
        message: 'System setting not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'System setting updated successfully',
      data: setting
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating system setting',
      error: error.message
    });
  }
};

// Delete system setting
const deleteSystemSetting = async (req, res) => {
  try {
    const setting = await SystemSetting.findByIdAndDelete(req.params.id);

    if (!setting) {
      return res.status(404).json({
        success: false,
        message: 'System setting not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'System setting deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting system setting',
      error: error.message
    });
  }
};

// Get system settings by type
const getSystemSettingsByType = async (req, res) => {
  try {
    const { type } = req.params;

    const settings = await SystemSetting.find({ setting_type: type })
      .populate('updated_by_user_id', 'full_name email username')
      .sort({ setting_key: 1 });
    
    res.status(200).json({
      success: true,
      count: settings.length,
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching system settings by type',
      error: error.message
    });
  }
};

// Get multiple settings by keys
const getSystemSettingsByKeys = async (req, res) => {
  try {
    const { keys } = req.query;
    
    if (!keys) {
      return res.status(400).json({
        success: false,
        message: 'Keys parameter is required (comma-separated)'
      });
    }

    const keyArray = keys.split(',').map(k => k.trim().toLowerCase());
    const settings = await SystemSetting.find({ 
      setting_key: { $in: keyArray } 
    })
      .populate('updated_by_user_id', 'full_name email username')
      .sort({ setting_key: 1 });

    // Create a map for easy lookup
    const settingsMap = {};
    settings.forEach(setting => {
      settingsMap[setting.setting_key] = setting;
    });

    res.status(200).json({
      success: true,
      count: settings.length,
      data: settings,
      map: settingsMap
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching system settings by keys',
      error: error.message
    });
  }
};

// Bulk update system settings
const bulkUpdateSystemSettings = async (req, res) => {
  try {
    const { settings, updated_by_user_id } = req.body;

    if (!Array.isArray(settings) || settings.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Settings array is required'
      });
    }

    // Validate updated_by_user if provided
    if (updated_by_user_id) {
      const user = await User.findById(updated_by_user_id);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'User not found'
        });
      }
    }

    const results = [];
    const errors = [];

    for (const settingData of settings) {
      try {
        const { setting_key, setting_value, description } = settingData;
        
        const setting = await SystemSetting.findOneAndUpdate(
          { setting_key: setting_key.toLowerCase() },
          {
            $set: {
              setting_value,
              description: description || undefined,
              updated_by_user_id: updated_by_user_id || null
            }
          },
          { new: true, runValidators: true, upsert: false }
        );

        if (setting) {
          results.push(setting);
        } else {
          errors.push({ setting_key, error: 'Setting not found' });
        }
      } catch (error) {
        errors.push({ 
          setting_key: settingData.setting_key, 
          error: error.message 
        });
      }
    }

    res.status(200).json({
      success: true,
      message: `Updated ${results.length} settings`,
      updated: results.length,
      errors: errors.length,
      data: results,
      errors_list: errors
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error bulk updating system settings',
      error: error.message
    });
  }
};

module.exports = {
  getAllSystemSettings,
  getSystemSettingById,
  getSystemSettingByKey,
  createSystemSetting,
  updateSystemSetting,
  updateSystemSettingByKey,
  deleteSystemSetting,
  getSystemSettingsByType,
  getSystemSettingsByKeys,
  bulkUpdateSystemSettings
};

