const Notification = require('../models/Notification');
const User = require('../models/User');

// Get all notifications
const getAllNotifications = async (req, res) => {
  try {
    const {
      user_id,
      notification_type,
      priority,
      is_read,
      related_resource_type,
      related_resource_id,
      start_date,
      end_date,
      page = 1,
      limit = 10,
      sort = '-sent_at'
    } = req.query;

    const query = {};

    // Build query filters
    if (user_id) query.user_id = user_id;
    if (notification_type) query.notification_type = notification_type;
    if (priority) query.priority = priority;
    if (is_read !== undefined) query.is_read = is_read === 'true';
    if (related_resource_type) query.related_resource_type = related_resource_type;
    if (related_resource_id) query.related_resource_id = related_resource_id;

    // Date range filter
    if (start_date || end_date) {
      query.sent_at = {};
      if (start_date) query.sent_at.$gte = new Date(start_date);
      if (end_date) query.sent_at.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const notifications = await Notification.find(query)
      .populate('user_id', 'full_name email username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Notification.countDocuments(query);

    res.status(200).json({
      success: true,
      count: notifications.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching notifications',
      error: error.message
    });
  }
};

// Get notification by ID
const getNotificationById = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id)
      .populate('user_id', 'full_name email username role_id department_id');
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching notification',
      error: error.message
    });
  }
};

// Create new notification
const createNotification = async (req, res) => {
  try {
    const {
      user_id,
      notification_type,
      title,
      message,
      related_resource_type,
      related_resource_id,
      priority,
      sent_at
    } = req.body;

    // Validate user exists
    const user = await User.findById(user_id);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'User not found'
      });
    }

    const notification = new Notification({
      user_id,
      notification_type,
      title,
      message,
      related_resource_type: related_resource_type || null,
      related_resource_id: related_resource_id || null,
      priority: priority || 'medium',
      is_read: false,
      sent_at: sent_at || new Date(),
      read_at: null
    });

    const savedNotification = await notification.save();
    
    const populatedNotification = await Notification.findById(savedNotification._id)
      .populate('user_id', 'full_name email username');

    res.status(201).json({
      success: true,
      message: 'Notification created successfully',
      data: populatedNotification
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating notification',
      error: error.message
    });
  }
};

// Update notification
const updateNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const notification = await Notification.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('user_id', 'full_name email username');

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Notification updated successfully',
      data: notification
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating notification',
      error: error.message
    });
  }
};

// Delete notification
const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting notification',
      error: error.message
    });
  }
};

// Mark notification as read
const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findByIdAndUpdate(
      id,
      {
        $set: {
          is_read: true,
          read_at: new Date()
        }
      },
      { new: true }
    )
      .populate('user_id', 'full_name email username');

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error marking notification as read',
      error: error.message
    });
  }
};

// Mark notification as unread
const markAsUnread = async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findByIdAndUpdate(
      id,
      {
        $set: {
          is_read: false,
          read_at: null
        }
      },
      { new: true }
    )
      .populate('user_id', 'full_name email username');

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Notification marked as unread',
      data: notification
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error marking notification as unread',
      error: error.message
    });
  }
};

// Mark all notifications as read for a user
const markAllAsRead = async (req, res) => {
  try {
    const { user_id } = req.params;

    const result = await Notification.updateMany(
      { user_id, is_read: false },
      {
        $set: {
          is_read: true,
          read_at: new Date()
        }
      }
    );

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} notifications marked as read`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error marking all notifications as read',
      error: error.message
    });
  }
};

// Get notifications by user
const getNotificationsByUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { is_read, notification_type, priority, limit = 50 } = req.query;

    const query = { user_id };
    if (is_read !== undefined) query.is_read = is_read === 'true';
    if (notification_type) query.notification_type = notification_type;
    if (priority) query.priority = priority;

    const notifications = await Notification.find(query)
      .populate('user_id', 'full_name email username')
      .sort({ sent_at: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching notifications by user',
      error: error.message
    });
  }
};

// Get unread notifications for a user
const getUnreadNotifications = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { notification_type, priority, limit = 50 } = req.query;

    const query = { user_id, is_read: false };
    if (notification_type) query.notification_type = notification_type;
    if (priority) query.priority = priority;

    const notifications = await Notification.find(query)
      .populate('user_id', 'full_name email username')
      .sort({ priority: 1, sent_at: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching unread notifications',
      error: error.message
    });
  }
};

// Get urgent notifications
const getUrgentNotifications = async (req, res) => {
  try {
    const { user_id, is_read, limit = 50 } = req.query;

    const query = { priority: 'urgent' };
    if (user_id) query.user_id = user_id;
    if (is_read !== undefined) query.is_read = is_read === 'true';

    const notifications = await Notification.find(query)
      .populate('user_id', 'full_name email username')
      .sort({ sent_at: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching urgent notifications',
      error: error.message
    });
  }
};

// Get notification count for a user
const getNotificationCount = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { is_read, notification_type, priority } = req.query;

    const query = { user_id };
    if (is_read !== undefined) query.is_read = is_read === 'true';
    if (notification_type) query.notification_type = notification_type;
    if (priority) query.priority = priority;

    const count = await Notification.countDocuments(query);

    res.status(200).json({
      success: true,
      count: count
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching notification count',
      error: error.message
    });
  }
};

// Get recent notifications
const getRecentNotifications = async (req, res) => {
  try {
    const { hours = 24, user_id, limit = 100 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setHours(cutoffDate.getHours() - parseInt(hours));

    const query = { sent_at: { $gte: cutoffDate } };
    if (user_id) query.user_id = user_id;

    const notifications = await Notification.find(query)
      .populate('user_id', 'full_name email username')
      .sort({ sent_at: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent notifications',
      error: error.message
    });
  }
};

module.exports = {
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
};

