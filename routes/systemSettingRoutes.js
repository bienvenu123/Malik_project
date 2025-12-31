const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/systemSettingController');

// Get all system settings (with filters via query params)
router.get('/', getAllSystemSettings);

// Get multiple settings by keys
router.get('/keys', getSystemSettingsByKeys);

// Get system settings by type
router.get('/type/:type', getSystemSettingsByType);

// Get system setting by key
router.get('/key/:key', getSystemSettingByKey);

// Get system setting by ID
router.get('/:id', getSystemSettingById);

// Create new system setting
router.post('/', createSystemSetting);

// Bulk update system settings
router.post('/bulk-update', bulkUpdateSystemSettings);

// Update system setting
router.put('/:id', updateSystemSetting);
router.patch('/:id', updateSystemSetting);

// Update system setting by key
router.put('/key/:key', updateSystemSettingByKey);
router.patch('/key/:key', updateSystemSettingByKey);

// Delete system setting
router.delete('/:id', deleteSystemSetting);

module.exports = router;

