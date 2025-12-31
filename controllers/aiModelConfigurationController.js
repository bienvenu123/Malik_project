const AIModelConfiguration = require('../models/AIModelConfiguration');

// Get all AI model configurations
const getAllAIModelConfigurations = async (req, res) => {
  try {
    const {
      model_name,
      model_version,
      model_type,
      is_active,
      page = 1,
      limit = 10,
      sort = '-created_at'
    } = req.query;

    const query = {};

    // Build query filters
    if (model_name) query.model_name = { $regex: model_name, $options: 'i' };
    if (model_version) query.model_version = model_version;
    if (model_type) query.model_type = model_type;
    if (is_active !== undefined) query.is_active = is_active === 'true';

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const configurations = await AIModelConfiguration.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AIModelConfiguration.countDocuments(query);

    res.status(200).json({
      success: true,
      count: configurations.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: configurations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching AI model configurations',
      error: error.message
    });
  }
};

// Get AI model configuration by ID
const getAIModelConfigurationById = async (req, res) => {
  try {
    const configuration = await AIModelConfiguration.findById(req.params.id);
    
    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'AI model configuration not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: configuration
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching AI model configuration',
      error: error.message
    });
  }
};

// Get AI model configuration by name and version
const getAIModelConfigurationByNameVersion = async (req, res) => {
  try {
    const { model_name, model_version } = req.params;

    const configuration = await AIModelConfiguration.findOne({
      model_name,
      model_version
    });
    
    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'AI model configuration not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: configuration
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching AI model configuration',
      error: error.message
    });
  }
};

// Create new AI model configuration
const createAIModelConfiguration = async (req, res) => {
  try {
    const {
      model_name,
      model_version,
      model_type,
      parameters,
      accuracy_metrics,
      deployed_at,
      is_active
    } = req.body;

    // Check if configuration already exists
    const existingConfig = await AIModelConfiguration.findOne({
      model_name,
      model_version
    });

    if (existingConfig) {
      return res.status(400).json({
        success: false,
        message: 'AI model configuration with this name and version already exists'
      });
    }

    const configuration = new AIModelConfiguration({
      model_name,
      model_version,
      model_type,
      parameters: parameters || {},
      accuracy_metrics: accuracy_metrics || {},
      deployed_at: deployed_at ? new Date(deployed_at) : null,
      is_active: is_active !== undefined ? is_active : false
    });

    const savedConfiguration = await configuration.save();

    res.status(201).json({
      success: true,
      message: 'AI model configuration created successfully',
      data: savedConfiguration
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating AI model configuration',
      error: error.message
    });
  }
};

// Update AI model configuration
const updateAIModelConfiguration = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // If is_active is being set to true and deployed_at is not set, set it
    if (updateData.is_active === true) {
      const currentConfig = await AIModelConfiguration.findById(id);
      if (currentConfig && !currentConfig.deployed_at && !updateData.deployed_at) {
        updateData.deployed_at = new Date();
      }
    }

    // If model_name or model_version is being updated, check for duplicates
    if (updateData.model_name || updateData.model_version) {
      const currentConfig = await AIModelConfiguration.findById(id);
      if (!currentConfig) {
        return res.status(404).json({
          success: false,
          message: 'AI model configuration not found'
        });
      }

      const modelName = updateData.model_name || currentConfig.model_name;
      const modelVersion = updateData.model_version || currentConfig.model_version;

      const existingConfig = await AIModelConfiguration.findOne({
        model_name: modelName,
        model_version: modelVersion,
        _id: { $ne: id }
      });

      if (existingConfig) {
        return res.status(400).json({
          success: false,
          message: 'AI model configuration with this name and version already exists'
        });
      }
    }

    const configuration = await AIModelConfiguration.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'AI model configuration not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'AI model configuration updated successfully',
      data: configuration
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating AI model configuration',
      error: error.message
    });
  }
};

// Delete AI model configuration
const deleteAIModelConfiguration = async (req, res) => {
  try {
    const configuration = await AIModelConfiguration.findById(req.params.id);

    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'AI model configuration not found'
      });
    }

    // Prevent deletion of active models
    if (configuration.is_active) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete active AI model configuration. Please deactivate it first.'
      });
    }

    await AIModelConfiguration.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'AI model configuration deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting AI model configuration',
      error: error.message
    });
  }
};

// Activate AI model configuration
const activateAIModelConfiguration = async (req, res) => {
  try {
    const { id } = req.params;

    const configuration = await AIModelConfiguration.findById(id);
    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'AI model configuration not found'
      });
    }

    // Deactivate other active models of the same type
    await AIModelConfiguration.updateMany(
      { 
        model_type: configuration.model_type,
        is_active: true,
        _id: { $ne: id }
      },
      { $set: { is_active: false } }
    );

    // Activate this model
    const updatedConfiguration = await AIModelConfiguration.findByIdAndUpdate(
      id,
      {
        $set: {
          is_active: true,
          deployed_at: configuration.deployed_at || new Date()
        }
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'AI model configuration activated successfully',
      data: updatedConfiguration
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error activating AI model configuration',
      error: error.message
    });
  }
};

// Deactivate AI model configuration
const deactivateAIModelConfiguration = async (req, res) => {
  try {
    const { id } = req.params;

    const configuration = await AIModelConfiguration.findByIdAndUpdate(
      id,
      { $set: { is_active: false } },
      { new: true }
    );

    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'AI model configuration not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'AI model configuration deactivated successfully',
      data: configuration
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error deactivating AI model configuration',
      error: error.message
    });
  }
};

// Get active AI model configurations
const getActiveAIModelConfigurations = async (req, res) => {
  try {
    const { model_type } = req.query;

    const query = { is_active: true };
    if (model_type) query.model_type = model_type;

    const configurations = await AIModelConfiguration.find(query)
      .sort({ deployed_at: -1 });
    
    res.status(200).json({
      success: true,
      count: configurations.length,
      data: configurations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching active AI model configurations',
      error: error.message
    });
  }
};

// Get AI model configurations by type
const getAIModelConfigurationsByType = async (req, res) => {
  try {
    const { model_type } = req.params;
    const { is_active } = req.query;

    const query = { model_type };
    if (is_active !== undefined) query.is_active = is_active === 'true';

    const configurations = await AIModelConfiguration.find(query)
      .sort({ model_version: -1, created_at: -1 });
    
    res.status(200).json({
      success: true,
      count: configurations.length,
      data: configurations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching AI model configurations by type',
      error: error.message
    });
  }
};

// Get AI model configurations by name
const getAIModelConfigurationsByName = async (req, res) => {
  try {
    const { model_name } = req.params;
    const { is_active } = req.query;

    const query = { model_name: { $regex: model_name, $options: 'i' } };
    if (is_active !== undefined) query.is_active = is_active === 'true';

    const configurations = await AIModelConfiguration.find(query)
      .sort({ model_version: -1 });
    
    res.status(200).json({
      success: true,
      count: configurations.length,
      data: configurations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching AI model configurations by name',
      error: error.message
    });
  }
};

// Update accuracy metrics
const updateAccuracyMetrics = async (req, res) => {
  try {
    const { id } = req.params;
    const { accuracy_metrics } = req.body;

    if (!accuracy_metrics || typeof accuracy_metrics !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Accuracy metrics must be a valid JSON object'
      });
    }

    const configuration = await AIModelConfiguration.findByIdAndUpdate(
      id,
      { $set: { accuracy_metrics } },
      { new: true, runValidators: true }
    );

    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'AI model configuration not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Accuracy metrics updated successfully',
      data: configuration
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating accuracy metrics',
      error: error.message
    });
  }
};

// Get AI model configuration statistics
const getAIModelConfigurationStatistics = async (req, res) => {
  try {
    const configurations = await AIModelConfiguration.find();

    const stats = {
      total_configurations: configurations.length,
      active_configurations: configurations.filter(c => c.is_active).length,
      by_type: {
        anomaly_detection: 0,
        predictive_maintenance: 0,
        optimization: 0
      },
      by_status: {
        active: 0,
        inactive: 0
      },
      models_with_metrics: 0,
      average_accuracy: {}
    };

    let totalAccuracy = {};

    configurations.forEach(config => {
      // Count by type
      if (stats.by_type[config.model_type] !== undefined) {
        stats.by_type[config.model_type]++;
      }

      // Count by status
      if (config.is_active) {
        stats.by_status.active++;
      } else {
        stats.by_status.inactive++;
      }

      // Track accuracy metrics
      if (config.accuracy_metrics && Object.keys(config.accuracy_metrics).length > 0) {
        stats.models_with_metrics++;
        
        // Aggregate accuracy metrics (assuming common metric names)
        Object.keys(config.accuracy_metrics).forEach(metric => {
          if (typeof config.accuracy_metrics[metric] === 'number') {
            if (!totalAccuracy[metric]) {
              totalAccuracy[metric] = { sum: 0, count: 0 };
            }
            totalAccuracy[metric].sum += config.accuracy_metrics[metric];
            totalAccuracy[metric].count++;
          }
        });
      }
    });

    // Calculate averages
    Object.keys(totalAccuracy).forEach(metric => {
      if (totalAccuracy[metric].count > 0) {
        stats.average_accuracy[metric] = totalAccuracy[metric].sum / totalAccuracy[metric].count;
      }
    });

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching AI model configuration statistics',
      error: error.message
    });
  }
};

module.exports = {
  getAllAIModelConfigurations,
  getAIModelConfigurationById,
  getAIModelConfigurationByNameVersion,
  createAIModelConfiguration,
  updateAIModelConfiguration,
  deleteAIModelConfiguration,
  activateAIModelConfiguration,
  deactivateAIModelConfiguration,
  getActiveAIModelConfigurations,
  getAIModelConfigurationsByType,
  getAIModelConfigurationsByName,
  updateAccuracyMetrics,
  getAIModelConfigurationStatistics
};

