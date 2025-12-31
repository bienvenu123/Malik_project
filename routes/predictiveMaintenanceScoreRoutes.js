const express = require('express');
const router = express.Router();
const {
  getAllPredictiveMaintenanceScores,
  getPredictiveMaintenanceScoreById,
  createPredictiveMaintenanceScore,
  updatePredictiveMaintenanceScore,
  deletePredictiveMaintenanceScore,
  getPredictiveMaintenanceScoresByAsset,
  getHighRiskAssets,
  getAssetsWithUpcomingFailures,
  getLatestPredictionsByAsset,
  getPredictiveMaintenanceStatistics,
  getRecentPredictions
} = require('../controllers/predictiveMaintenanceScoreController');

// Get all predictive maintenance scores (with filters via query params)
router.get('/', getAllPredictiveMaintenanceScores);

// Get recent predictions
router.get('/recent', getRecentPredictions);

// Get high-risk assets
router.get('/high-risk', getHighRiskAssets);

// Get assets with upcoming failures
router.get('/upcoming-failures', getAssetsWithUpcomingFailures);

// Get latest predictions by asset
router.get('/latest', getLatestPredictionsByAsset);

// Get predictive maintenance statistics
router.get('/statistics', getPredictiveMaintenanceStatistics);

// Get predictive maintenance scores by asset
router.get('/asset/:asset_id', getPredictiveMaintenanceScoresByAsset);

// Get predictive maintenance score by ID
router.get('/:id', getPredictiveMaintenanceScoreById);

// Create new predictive maintenance score
router.post('/', createPredictiveMaintenanceScore);

// Update predictive maintenance score
router.put('/:id', updatePredictiveMaintenanceScore);
router.patch('/:id', updatePredictiveMaintenanceScore);

// Delete predictive maintenance score
router.delete('/:id', deletePredictiveMaintenanceScore);

module.exports = router;

