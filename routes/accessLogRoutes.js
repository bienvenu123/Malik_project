const express = require('express');
const router = express.Router();
const {
  getAllAccessLogs,
  getAccessLogById,
  createAccessLog,
  updateAccessLog,
  deleteAccessLog,
  getAccessLogsByUser,
  getAccessLogsByResource,
  getFailedAccessAttempts,
  getAccessLogsByActionType,
  getAccessLogsByIP,
  getAccessLogStatistics,
  getRecentAccessLogs
} = require('../controllers/accessLogController');

// Get all access logs (with filters via query params)
router.get('/', getAllAccessLogs);

// Get recent access logs
router.get('/recent', getRecentAccessLogs);

// Get failed access attempts
router.get('/failed', getFailedAccessAttempts);

// Get access log statistics
router.get('/statistics', getAccessLogStatistics);

// Get access logs by action type
router.get('/action/:action_type', getAccessLogsByActionType);

// Get access logs by IP address
router.get('/ip/:ip_address', getAccessLogsByIP);

// Get access logs by user
router.get('/user/:user_id', getAccessLogsByUser);

// Get access logs by resource
router.get('/resource/:resource_type/:resource_id', getAccessLogsByResource);

// Get access log by ID
router.get('/:id', getAccessLogById);

// Create new access log
router.post('/', createAccessLog);

// Update access log
router.put('/:id', updateAccessLog);
router.patch('/:id', updateAccessLog);

// Delete access log
router.delete('/:id', deleteAccessLog);

module.exports = router;

