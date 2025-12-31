const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/aiModelConfigurationController');

// Get all AI model configurations (with filters via query params)
router.get('/', getAllAIModelConfigurations);

// Get active AI model configurations
router.get('/active', getActiveAIModelConfigurations);

// Get AI model configuration statistics
router.get('/statistics', getAIModelConfigurationStatistics);

// Get AI model configurations by type
router.get('/type/:model_type', getAIModelConfigurationsByType);

// Get AI model configurations by name
router.get('/name/:model_name', getAIModelConfigurationsByName);

// Get AI model configuration by name and version
router.get('/:model_name/:model_version', getAIModelConfigurationByNameVersion);

// Get AI model configuration by ID
router.get('/:id', getAIModelConfigurationById);

// Create new AI model configuration
router.post('/', createAIModelConfiguration);

// Update AI model configuration
router.put('/:id', updateAIModelConfiguration);
router.patch('/:id', updateAIModelConfiguration);

// Activate AI model configuration
router.patch('/:id/activate', activateAIModelConfiguration);

// Deactivate AI model configuration
router.patch('/:id/deactivate', deactivateAIModelConfiguration);

// Update accuracy metrics
router.patch('/:id/accuracy-metrics', updateAccuracyMetrics);

// Delete AI model configuration
router.delete('/:id', deleteAIModelConfiguration);

module.exports = router;

