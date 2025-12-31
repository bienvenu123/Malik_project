const express = require('express');
const router = express.Router();
const {
  getAllRFIDReaders,
  getRFIDReaderById,
  getRFIDReaderByName,
  getRFIDReaderByIP,
  createRFIDReader,
  updateRFIDReader,
  deleteRFIDReader,
  getRFIDReadersByLocation,
  getRFIDReadersByStatus,
  updateHeartbeat,
  updateStatus,
  getOfflineReaders
} = require('../controllers/rfidReaderController');

// Get all RFID readers (with filters via query params)
router.get('/', getAllRFIDReaders);

// Get offline readers
router.get('/offline', getOfflineReaders);

// Get RFID readers by status
router.get('/status/:status', getRFIDReadersByStatus);

// Get RFID readers by location
router.get('/location/:locationId', getRFIDReadersByLocation);

// Get RFID reader by IP address
router.get('/ip/:ip', getRFIDReaderByIP);

// Get RFID reader by name
router.get('/name/:name', getRFIDReaderByName);

// Get RFID reader by ID
router.get('/:id', getRFIDReaderById);

// Create new RFID reader
router.post('/', createRFIDReader);

// Update RFID reader
router.put('/:id', updateRFIDReader);
router.patch('/:id', updateRFIDReader);

// Update heartbeat
router.patch('/:id/heartbeat', updateHeartbeat);
router.post('/heartbeat', updateHeartbeat); // Alternative endpoint for heartbeat updates

// Update status
router.patch('/:id/status', updateStatus);

// Delete RFID reader
router.delete('/:id', deleteRFIDReader);

module.exports = router;

