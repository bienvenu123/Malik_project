const express = require('express');
const router = express.Router();
const {
  getAllAnomalyDetections,
  getAnomalyDetectionById,
  createAnomalyDetection,
  updateAnomalyDetection,
  deleteAnomalyDetection,
  markAsFalsePositive,
  resolveAnomalyDetection,
  getUnresolvedDetections,
  getAnomalyDetectionsByAsset,
  getCriticalDetections,
  getAnomalyDetectionStatistics,
  getRecentAnomalyDetections
} = require('../controllers/anomalyDetectionController');

// Get all anomaly detections (with filters via query params)
router.get('/', getAllAnomalyDetections);

// Get recent anomaly detections
router.get('/recent', getRecentAnomalyDetections);

// Get unresolved detections
router.get('/unresolved', getUnresolvedDetections);

// Get critical detections
router.get('/critical', getCriticalDetections);

// Get anomaly detection statistics
router.get('/statistics', getAnomalyDetectionStatistics);

// Get anomaly detections by asset
router.get('/asset/:asset_id', getAnomalyDetectionsByAsset);

// Get anomaly detection by ID
router.get('/:id', getAnomalyDetectionById);

// Create new anomaly detection
router.post('/', createAnomalyDetection);

// Update anomaly detection
router.put('/:id', updateAnomalyDetection);
router.patch('/:id', updateAnomalyDetection);

// Mark as false positive
router.patch('/:id/false-positive', markAsFalsePositive);

// Resolve anomaly detection
router.patch('/:id/resolve', resolveAnomalyDetection);

// Delete anomaly detection
router.delete('/:id', deleteAnomalyDetection);

module.exports = router;

