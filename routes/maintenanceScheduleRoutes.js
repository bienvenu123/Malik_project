const express = require('express');
const router = express.Router();
const {
  getAllMaintenanceSchedules,
  getMaintenanceScheduleById,
  createMaintenanceSchedule,
  updateMaintenanceSchedule,
  deleteMaintenanceSchedule,
  getMaintenanceSchedulesByAsset,
  getMaintenanceSchedulesByUser,
  getOverdueSchedules,
  getUpcomingSchedules,
  markMaintenanceCompleted,
  updateMaintenanceStatus
} = require('../controllers/maintenanceScheduleController');

// Get all maintenance schedules (with filters via query params)
router.get('/', getAllMaintenanceSchedules);

// Get overdue schedules
router.get('/overdue', getOverdueSchedules);

// Get upcoming schedules
router.get('/upcoming', getUpcomingSchedules);

// Get maintenance schedules by asset
router.get('/asset/:asset_id', getMaintenanceSchedulesByAsset);

// Get maintenance schedules by user
router.get('/user/:user_id', getMaintenanceSchedulesByUser);

// Get maintenance schedule by ID
router.get('/:id', getMaintenanceScheduleById);

// Create new maintenance schedule
router.post('/', createMaintenanceSchedule);

// Update maintenance schedule
router.put('/:id', updateMaintenanceSchedule);
router.patch('/:id', updateMaintenanceSchedule);

// Mark maintenance as completed
router.patch('/:id/complete', markMaintenanceCompleted);

// Update maintenance status
router.patch('/:id/status', updateMaintenanceStatus);

// Delete maintenance schedule
router.delete('/:id', deleteMaintenanceSchedule);

module.exports = router;

