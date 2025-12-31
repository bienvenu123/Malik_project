const express = require('express');
const router = express.Router();
const {
  getAllNotifications,
  getNotificationById,
  createNotification,
  updateNotification,
  deleteNotification,
  markAsRead,
  markAsUnread,
  markAllAsRead,
  getNotificationsByUser,
  getUnreadNotifications,
  getUrgentNotifications,
  getNotificationCount,
  getRecentNotifications
} = require('../controllers/notificationController');

// Get all notifications (with filters via query params)
router.get('/', getAllNotifications);

// Get recent notifications
router.get('/recent', getRecentNotifications);

// Get urgent notifications
router.get('/urgent', getUrgentNotifications);

// Get notification count for a user
router.get('/count/user/:user_id', getNotificationCount);

// Get unread notifications for a user
router.get('/unread/user/:user_id', getUnreadNotifications);

// Get notifications by user
router.get('/user/:user_id', getNotificationsByUser);

// Mark all notifications as read for a user
router.patch('/user/:user_id/mark-all-read', markAllAsRead);

// Mark notification as read
router.patch('/:id/read', markAsRead);

// Mark notification as unread
router.patch('/:id/unread', markAsUnread);

// Get notification by ID
router.get('/:id', getNotificationById);

// Create new notification
router.post('/', createNotification);

// Update notification
router.put('/:id', updateNotification);
router.patch('/:id', updateNotification);

// Delete notification
router.delete('/:id', deleteNotification);

module.exports = router;

