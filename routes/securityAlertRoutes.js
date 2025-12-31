const express = require('express');
const router = express.Router();
const {
  getAllSecurityAlerts,
  getSecurityAlertById,
  createSecurityAlert,
  updateSecurityAlert,
  deleteSecurityAlert,
  acknowledgeSecurityAlert,
  updateAlertStatus,
  getNewAlerts,
  getCriticalAlerts,
  getAlertsByAsset,
  getAlertsByLocation,
  getSecurityAlertStatistics,
  getRecentAlerts
} = require('../controllers/securityAlertController');

// Get all security alerts (with filters via query params)
router.get('/', getAllSecurityAlerts);

// Get recent alerts
router.get('/recent', getRecentAlerts);

// Get new/unacknowledged alerts
router.get('/new', getNewAlerts);

// Get critical alerts
router.get('/critical', getCriticalAlerts);

// Get security alert statistics
router.get('/statistics', getSecurityAlertStatistics);

// Get alerts by asset
router.get('/asset/:asset_id', getAlertsByAsset);

// Get alerts by location
router.get('/location/:location_id', getAlertsByLocation);

// Get security alert by ID
router.get('/:id', getSecurityAlertById);

// Create new security alert
router.post('/', createSecurityAlert);

// Update security alert
router.put('/:id', updateSecurityAlert);
router.patch('/:id', updateSecurityAlert);

// Acknowledge security alert
router.patch('/:id/acknowledge', acknowledgeSecurityAlert);

// Update alert status
router.patch('/:id/status', updateAlertStatus);

// Delete security alert
router.delete('/:id', deleteSecurityAlert);

module.exports = router;

