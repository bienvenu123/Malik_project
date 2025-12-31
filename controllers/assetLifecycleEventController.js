const AssetLifecycleEvent = require('../models/AssetLifecycleEvent');
const Asset = require('../models/Asset');

// Get all lifecycle events
const getAllLifecycleEvents = async (req, res) => {
  try {
    const {
      asset_id,
      event_type,
      performed_by_user_id,
      start_date,
      end_date,
      from_status,
      to_status,
      page = 1,
      limit = 10,
      sort = '-event_date'
    } = req.query;

    const query = {};

    // Build query filters
    if (asset_id) query.asset_id = asset_id;
    if (event_type) query.event_type = event_type;
    if (performed_by_user_id) query.performed_by_user_id = performed_by_user_id;
    if (from_status) query.from_status = from_status;
    if (to_status) query.to_status = to_status;

    // Date range filter
    if (start_date || end_date) {
      query.event_date = {};
      if (start_date) query.event_date.$gte = new Date(start_date);
      if (end_date) query.event_date.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const events = await AssetLifecycleEvent.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status current_location_id')
      .populate('performed_by_user_id', 'full_name email username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AssetLifecycleEvent.countDocuments(query);

    res.status(200).json({
      success: true,
      count: events.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: events
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching lifecycle events',
      error: error.message
    });
  }
};

// Get lifecycle event by ID
const getLifecycleEventById = async (req, res) => {
  try {
    const event = await AssetLifecycleEvent.findById(req.params.id)
      .populate('asset_id', 'asset_tag asset_name asset_status current_location_id condition')
      .populate('performed_by_user_id', 'full_name email username');
    
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Lifecycle event not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: event
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching lifecycle event',
      error: error.message
    });
  }
};

// Create new lifecycle event
const createLifecycleEvent = async (req, res) => {
  try {
    const {
      asset_id,
      event_type,
      event_date,
      performed_by_user_id,
      from_status,
      to_status,
      description,
      financial_impact
    } = req.body;

    // Validate asset exists
    const asset = await Asset.findById(asset_id);
    if (!asset) {
      return res.status(400).json({
        success: false,
        message: 'Asset not found'
      });
    }

    const event = new AssetLifecycleEvent({
      asset_id,
      event_type,
      event_date: event_date || new Date(),
      performed_by_user_id: performed_by_user_id || null,
      from_status: from_status || null,
      to_status: to_status || null,
      description,
      financial_impact: financial_impact || 0
    });

    const savedEvent = await event.save();
    
    // Update asset status if to_status is provided
    if (to_status) {
      await Asset.findByIdAndUpdate(asset_id, {
        asset_status: to_status
      });
    }

    const populatedEvent = await AssetLifecycleEvent.findById(savedEvent._id)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('performed_by_user_id', 'full_name email username');

    res.status(201).json({
      success: true,
      message: 'Lifecycle event created successfully',
      data: populatedEvent
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating lifecycle event',
      error: error.message
    });
  }
};

// Update lifecycle event
const updateLifecycleEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const event = await AssetLifecycleEvent.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('performed_by_user_id', 'full_name email username');

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Lifecycle event not found'
      });
    }

    // Update asset status if to_status is being updated
    if (updateData.to_status) {
      await Asset.findByIdAndUpdate(event.asset_id, {
        asset_status: updateData.to_status
      });
    }

    res.status(200).json({
      success: true,
      message: 'Lifecycle event updated successfully',
      data: event
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating lifecycle event',
      error: error.message
    });
  }
};

// Delete lifecycle event
const deleteLifecycleEvent = async (req, res) => {
  try {
    const event = await AssetLifecycleEvent.findByIdAndDelete(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Lifecycle event not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Lifecycle event deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting lifecycle event',
      error: error.message
    });
  }
};

// Get lifecycle events for a specific asset
const getLifecycleEventsByAsset = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { event_type, limit = 100 } = req.query;

    const query = { asset_id };
    if (event_type) query.event_type = event_type;

    const events = await AssetLifecycleEvent.find(query)
      .populate('performed_by_user_id', 'full_name email username')
      .sort({ event_date: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching lifecycle events by asset',
      error: error.message
    });
  }
};

// Get lifecycle events by type
const getLifecycleEventsByType = async (req, res) => {
  try {
    const { event_type } = req.params;
    const { start_date, end_date } = req.query;

    const query = { event_type };
    if (start_date || end_date) {
      query.event_date = {};
      if (start_date) query.event_date.$gte = new Date(start_date);
      if (end_date) query.event_date.$lte = new Date(end_date);
    }

    const events = await AssetLifecycleEvent.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('performed_by_user_id', 'full_name email username')
      .sort({ event_date: -1 });
    
    res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching lifecycle events by type',
      error: error.message
    });
  }
};

// Get lifecycle events by user
const getLifecycleEventsByUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { event_type, start_date, end_date } = req.query;

    const query = { performed_by_user_id: user_id };
    if (event_type) query.event_type = event_type;

    if (start_date || end_date) {
      query.event_date = {};
      if (start_date) query.event_date.$gte = new Date(start_date);
      if (end_date) query.event_date.$lte = new Date(end_date);
    }

    const events = await AssetLifecycleEvent.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .sort({ event_date: -1 });
    
    res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching lifecycle events by user',
      error: error.message
    });
  }
};

// Get asset lifecycle timeline
const getAssetLifecycleTimeline = async (req, res) => {
  try {
    const { asset_id } = req.params;

    const events = await AssetLifecycleEvent.find({ asset_id })
      .populate('performed_by_user_id', 'full_name email username')
      .sort({ event_date: 1 }); // Chronological order
    
    res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching asset lifecycle timeline',
      error: error.message
    });
  }
};

// Get financial impact summary
const getFinancialImpactSummary = async (req, res) => {
  try {
    const { asset_id, start_date, end_date } = req.query;

    const query = {};
    if (asset_id) query.asset_id = asset_id;
    if (start_date || end_date) {
      query.event_date = {};
      if (start_date) query.event_date.$gte = new Date(start_date);
      if (end_date) query.event_date.$lte = new Date(end_date);
    }

    const events = await AssetLifecycleEvent.find(query);

    const summary = {
      total_events: events.length,
      total_financial_impact: events.reduce((sum, e) => sum + (e.financial_impact || 0), 0),
      by_event_type: {},
      positive_impact: 0,
      negative_impact: 0,
      average_impact: 0
    };

    events.forEach(event => {
      const impact = event.financial_impact || 0;
      
      // Count by event type
      if (!summary.by_event_type[event.event_type]) {
        summary.by_event_type[event.event_type] = {
          count: 0,
          total_impact: 0
        };
      }
      summary.by_event_type[event.event_type].count++;
      summary.by_event_type[event.event_type].total_impact += impact;

      // Track positive/negative impact
      if (impact > 0) {
        summary.positive_impact += impact;
      } else if (impact < 0) {
        summary.negative_impact += Math.abs(impact);
      }
    });

    if (events.length > 0) {
      summary.average_impact = summary.total_financial_impact / events.length;
    }

    res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching financial impact summary',
      error: error.message
    });
  }
};

// Get recent lifecycle events
const getRecentLifecycleEvents = async (req, res) => {
  try {
    const { days = 30, limit = 50 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const events = await AssetLifecycleEvent.find({
      event_date: { $gte: cutoffDate }
    })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('performed_by_user_id', 'full_name email username')
      .sort({ event_date: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent lifecycle events',
      error: error.message
    });
  }
};

module.exports = {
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
};

