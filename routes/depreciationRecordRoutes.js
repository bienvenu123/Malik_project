const express = require('express');
const router = express.Router();
const {
  getAllDepreciationRecords,
  getDepreciationRecordById,
  createDepreciationRecord,
  updateDepreciationRecord,
  deleteDepreciationRecord,
  getDepreciationRecordsByAsset,
  getLatestDepreciationRecord,
  getDepreciationRecordsByMethod,
  getAssetsWithLowRemainingLife,
  getDepreciationStatistics,
  getRecentDepreciationRecords
} = require('../controllers/depreciationRecordController');

// Get all depreciation records (with filters via query params)
router.get('/', getAllDepreciationRecords);

// Get recent depreciation records
router.get('/recent', getRecentDepreciationRecords);

// Get assets with low remaining useful life
router.get('/low-remaining-life', getAssetsWithLowRemainingLife);

// Get depreciation statistics
router.get('/statistics', getDepreciationStatistics);

// Get depreciation records by method
router.get('/method/:method', getDepreciationRecordsByMethod);

// Get latest depreciation record for an asset
router.get('/asset/:asset_id/latest', getLatestDepreciationRecord);

// Get depreciation records by asset
router.get('/asset/:asset_id', getDepreciationRecordsByAsset);

// Get depreciation record by ID
router.get('/:id', getDepreciationRecordById);

// Create new depreciation record
router.post('/', createDepreciationRecord);

// Update depreciation record
router.put('/:id', updateDepreciationRecord);
router.patch('/:id', updateDepreciationRecord);

// Delete depreciation record
router.delete('/:id', deleteDepreciationRecord);

module.exports = router;

