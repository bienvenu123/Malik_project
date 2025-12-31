const express = require('express');
const router = express.Router();
const {
  getAllLifecycleEvents,
  getLifecycleEventById,
  createLifecycleEvent,
  updateLifecycleEvent,
  deleteLifecycleEvent,
  getLifecycleEventsByAsset,
  getLifecycleEventsByType,
  getLifecycleEventsByUser,
  getAssetLifecycleTimeline,
  getFinancialImpactSummary,
  getRecentLifecycleEvents
} = require('../controllers/assetLifecycleEventController');

// Get all lifecycle events (with filters via query params)
router.get('/', getAllLifecycleEvents);

// Get recent lifecycle events
router.get('/recent', getRecentLifecycleEvents);

// Get financial impact summary
router.get('/financial-summary', getFinancialImpactSummary);

// Get lifecycle events by type
router.get('/type/:event_type', getLifecycleEventsByType);

// Get lifecycle events by user
router.get('/user/:user_id', getLifecycleEventsByUser);

// Get asset lifecycle timeline
router.get('/asset/:asset_id/timeline', getAssetLifecycleTimeline);

// Get lifecycle events by asset
router.get('/asset/:asset_id', getLifecycleEventsByAsset);

// Get lifecycle event by ID
router.get('/:id', getLifecycleEventById);

// Create new lifecycle event
router.post('/', createLifecycleEvent);

// Update lifecycle event
router.put('/:id', updateLifecycleEvent);
router.patch('/:id', updateLifecycleEvent);

// Delete lifecycle event
router.delete('/:id', deleteLifecycleEvent);

module.exports = router;

