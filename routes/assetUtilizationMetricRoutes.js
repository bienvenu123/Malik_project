const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/assetUtilizationMetricController');

// Get all utilization metrics (with filters via query params)
router.get('/', getAllUtilizationMetrics);

// Get recent utilization metrics
router.get('/recent', getRecentUtilizationMetrics);

// Get low utilization assets
router.get('/low-utilization', getLowUtilizationAssets);

// Get utilization statistics
router.get('/statistics', getUtilizationStatistics);

// Get utilization metrics by asset
router.get('/asset/:asset_id', getUtilizationMetricsByAsset);

// Get utilization metrics by department
router.get('/department/:department_id', getUtilizationMetricsByDepartment);

// Get utilization metrics by user
router.get('/user/:user_id', getUtilizationMetricsByUser);

// Get utilization metric by ID
router.get('/:id', getUtilizationMetricById);

// Create new utilization metric
router.post('/', createUtilizationMetric);

// Update utilization metric
router.put('/:id', updateUtilizationMetric);
router.patch('/:id', updateUtilizationMetric);

// Delete utilization metric
router.delete('/:id', deleteUtilizationMetric);

module.exports = router;

