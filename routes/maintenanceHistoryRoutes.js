const express = require('express');
const router = express.Router();
const {
  getAllMaintenanceHistory,
  getMaintenanceHistoryById,
  createMaintenanceHistory,
  updateMaintenanceHistory,
  deleteMaintenanceHistory,
  getMaintenanceHistoryByAsset,
  getMaintenanceHistoryByUser,
  getMaintenanceHistoryBySchedule,
  getMaintenanceStatistics,
  getFailedMaintenances,
  getRecentMaintenanceHistory
} = require('../controllers/maintenanceHistoryController');

// Get all maintenance history (with filters via query params)
router.get('/', getAllMaintenanceHistory);

// Get recent maintenance history
router.get('/recent', getRecentMaintenanceHistory);

// Get failed maintenances
router.get('/failed', getFailedMaintenances);

// Get maintenance statistics for an asset
router.get('/statistics/asset/:asset_id', getMaintenanceStatistics);

// Get maintenance history by asset
router.get('/asset/:asset_id', getMaintenanceHistoryByAsset);

// Get maintenance history by user
router.get('/user/:user_id', getMaintenanceHistoryByUser);

// Get maintenance history by schedule
router.get('/schedule/:schedule_id', getMaintenanceHistoryBySchedule);

// Get maintenance history by ID
router.get('/:id', getMaintenanceHistoryById);

// Create new maintenance history record
router.post('/', createMaintenanceHistory);

// Update maintenance history record
router.put('/:id', updateMaintenanceHistory);
router.patch('/:id', updateMaintenanceHistory);

// Delete maintenance history record
router.delete('/:id', deleteMaintenanceHistory);

module.exports = router;

