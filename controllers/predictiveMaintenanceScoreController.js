const PredictiveMaintenanceScore = require('../models/PredictiveMaintenanceScore');
const Asset = require('../models/Asset');

// Get all predictive maintenance scores
const getAllPredictiveMaintenanceScores = async (req, res) => {
  try {
    const {
      asset_id,
      min_failure_probability,
      max_failure_probability,
      min_confidence_level,
      estimated_failure_date_start,
      estimated_failure_date_end,
      start_date,
      end_date,
      ai_model_version,
      page = 1,
      limit = 10,
      sort = '-prediction_date'
    } = req.query;

    const query = {};

    // Build query filters
    if (asset_id) query.asset_id = asset_id;
    if (ai_model_version) query.ai_model_version = ai_model_version;

    // Failure probability range filter
    if (min_failure_probability || max_failure_probability) {
      query.failure_probability = {};
      if (min_failure_probability) query.failure_probability.$gte = parseFloat(min_failure_probability);
      if (max_failure_probability) query.failure_probability.$lte = parseFloat(max_failure_probability);
    }

    // Confidence level filter
    if (min_confidence_level) {
      query.confidence_level = { $gte: parseFloat(min_confidence_level) };
    }

    // Estimated failure date range filter
    if (estimated_failure_date_start || estimated_failure_date_end) {
      query.estimated_failure_date = {};
      if (estimated_failure_date_start) query.estimated_failure_date.$gte = new Date(estimated_failure_date_start);
      if (estimated_failure_date_end) query.estimated_failure_date.$lte = new Date(estimated_failure_date_end);
    }

    // Prediction date range filter
    if (start_date || end_date) {
      query.prediction_date = {};
      if (start_date) query.prediction_date.$gte = new Date(start_date);
      if (end_date) query.prediction_date.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const scores = await PredictiveMaintenanceScore.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status asset_type_id condition')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await PredictiveMaintenanceScore.countDocuments(query);

    res.status(200).json({
      success: true,
      count: scores.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: scores
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching predictive maintenance scores',
      error: error.message
    });
  }
};

// Get predictive maintenance score by ID
const getPredictiveMaintenanceScoreById = async (req, res) => {
  try {
    const score = await PredictiveMaintenanceScore.findById(req.params.id)
      .populate('asset_id', 'asset_tag asset_name asset_status asset_type_id condition current_location_id');
    
    if (!score) {
      return res.status(404).json({
        success: false,
        message: 'Predictive maintenance score not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: score
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching predictive maintenance score',
      error: error.message
    });
  }
};

// Create new predictive maintenance score
const createPredictiveMaintenanceScore = async (req, res) => {
  try {
    const {
      asset_id,
      prediction_date,
      failure_probability,
      recommended_action,
      estimated_failure_date,
      confidence_level,
      factors,
      ai_model_version
    } = req.body;

    // Validate asset exists
    const asset = await Asset.findById(asset_id);
    if (!asset) {
      return res.status(400).json({
        success: false,
        message: 'Asset not found'
      });
    }

    // Validate failure_probability
    if (failure_probability === undefined || failure_probability < 0 || failure_probability > 1) {
      return res.status(400).json({
        success: false,
        message: 'Failure probability must be between 0 and 1'
      });
    }

    const score = new PredictiveMaintenanceScore({
      asset_id,
      prediction_date: prediction_date || new Date(),
      failure_probability,
      recommended_action: recommended_action || null,
      estimated_failure_date: estimated_failure_date ? new Date(estimated_failure_date) : null,
      confidence_level: confidence_level || 0.5,
      factors: factors || {},
      ai_model_version: ai_model_version || null
    });

    const savedScore = await score.save();
    
    const populatedScore = await PredictiveMaintenanceScore.findById(savedScore._id)
      .populate('asset_id', 'asset_tag asset_name asset_status');

    res.status(201).json({
      success: true,
      message: 'Predictive maintenance score created successfully',
      data: populatedScore
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating predictive maintenance score',
      error: error.message
    });
  }
};

// Update predictive maintenance score
const updatePredictiveMaintenanceScore = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Convert estimated_failure_date to Date if provided
    if (updateData.estimated_failure_date) {
      updateData.estimated_failure_date = new Date(updateData.estimated_failure_date);
    }

    const score = await PredictiveMaintenanceScore.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status');

    if (!score) {
      return res.status(404).json({
        success: false,
        message: 'Predictive maintenance score not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Predictive maintenance score updated successfully',
      data: score
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating predictive maintenance score',
      error: error.message
    });
  }
};

// Delete predictive maintenance score
const deletePredictiveMaintenanceScore = async (req, res) => {
  try {
    const score = await PredictiveMaintenanceScore.findByIdAndDelete(req.params.id);

    if (!score) {
      return res.status(404).json({
        success: false,
        message: 'Predictive maintenance score not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Predictive maintenance score deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting predictive maintenance score',
      error: error.message
    });
  }
};

// Get predictive maintenance scores by asset
const getPredictiveMaintenanceScoresByAsset = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { limit = 50, min_failure_probability } = req.query;

    const query = { asset_id };
    if (min_failure_probability) {
      query.failure_probability = { $gte: parseFloat(min_failure_probability) };
    }

    const scores = await PredictiveMaintenanceScore.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .sort({ prediction_date: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: scores.length,
      data: scores
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching predictive maintenance scores by asset',
      error: error.message
    });
  }
};

// Get high-risk assets (high failure probability)
const getHighRiskAssets = async (req, res) => {
  try {
    const { min_failure_probability = 0.7, min_confidence_level, limit = 50 } = req.query;

    const query = {
      failure_probability: { $gte: parseFloat(min_failure_probability) }
    };

    if (min_confidence_level) {
      query.confidence_level = { $gte: parseFloat(min_confidence_level) };
    }

    const scores = await PredictiveMaintenanceScore.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status asset_type_id condition current_location_id')
      .sort({ failure_probability: -1, confidence_level: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: scores.length,
      data: scores
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching high-risk assets',
      error: error.message
    });
  }
};

// Get assets with upcoming estimated failure dates
const getAssetsWithUpcomingFailures = async (req, res) => {
  try {
    const { days = 30, min_failure_probability = 0.5, limit = 50 } = req.query;
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + parseInt(days));

    const query = {
      estimated_failure_date: {
        $gte: new Date(),
        $lte: futureDate
      },
      failure_probability: { $gte: parseFloat(min_failure_probability) }
    };

    const scores = await PredictiveMaintenanceScore.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status asset_type_id condition')
      .sort({ estimated_failure_date: 1, failure_probability: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: scores.length,
      data: scores
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching assets with upcoming failures',
      error: error.message
    });
  }
};

// Get latest prediction for each asset
const getLatestPredictionsByAsset = async (req, res) => {
  try {
    const { min_failure_probability, limit = 100 } = req.query;

    // Get all assets with predictions
    const allScores = await PredictiveMaintenanceScore.find()
      .populate('asset_id', 'asset_tag asset_name asset_status asset_type_id')
      .sort({ asset_id: 1, prediction_date: -1 });

    // Group by asset and get latest prediction
    const latestPredictions = {};
    allScores.forEach(score => {
      const assetId = score.asset_id._id.toString();
      if (!latestPredictions[assetId]) {
        latestPredictions[assetId] = score;
      }
    });

    let predictions = Object.values(latestPredictions);

    // Filter by min_failure_probability if provided
    if (min_failure_probability) {
      predictions = predictions.filter(p => p.failure_probability >= parseFloat(min_failure_probability));
    }

    // Sort by failure probability and limit
    predictions = predictions
      .sort((a, b) => b.failure_probability - a.failure_probability)
      .slice(0, parseInt(limit));

    res.status(200).json({
      success: true,
      count: predictions.length,
      data: predictions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching latest predictions by asset',
      error: error.message
    });
  }
};

// Get predictive maintenance statistics
const getPredictiveMaintenanceStatistics = async (req, res) => {
  try {
    const { start_date, end_date, ai_model_version } = req.query;

    const query = {};
    if (ai_model_version) query.ai_model_version = ai_model_version;
    if (start_date || end_date) {
      query.prediction_date = {};
      if (start_date) query.prediction_date.$gte = new Date(start_date);
      if (end_date) query.prediction_date.$lte = new Date(end_date);
    }

    const scores = await PredictiveMaintenanceScore.find(query)
      .populate('asset_id', 'asset_tag asset_name');

    const stats = {
      total_predictions: scores.length,
      average_failure_probability: 0,
      average_confidence_level: 0,
      high_risk_count: 0, // failure_probability >= 0.7
      medium_risk_count: 0, // 0.4 <= failure_probability < 0.7
      low_risk_count: 0, // failure_probability < 0.4
      by_model_version: {},
      assets_with_predictions: new Set(),
      upcoming_failures: 0 // estimated_failure_date within next 30 days
    };

    let totalFailureProbability = 0;
    let totalConfidence = 0;
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    scores.forEach(score => {
      totalFailureProbability += score.failure_probability || 0;
      totalConfidence += score.confidence_level || 0;

      // Count by risk level
      if (score.failure_probability >= 0.7) {
        stats.high_risk_count++;
      } else if (score.failure_probability >= 0.4) {
        stats.medium_risk_count++;
      } else {
        stats.low_risk_count++;
      }

      // Count by model version
      if (score.ai_model_version) {
        if (!stats.by_model_version[score.ai_model_version]) {
          stats.by_model_version[score.ai_model_version] = {
            count: 0,
            average_failure_probability: 0,
            total_failure_probability: 0
          };
        }
        stats.by_model_version[score.ai_model_version].count++;
        stats.by_model_version[score.ai_model_version].total_failure_probability += score.failure_probability || 0;
      }

      // Track unique assets
      stats.assets_with_predictions.add(score.asset_id._id.toString());

      // Count upcoming failures
      if (score.estimated_failure_date && 
          score.estimated_failure_date >= new Date() && 
          score.estimated_failure_date <= thirtyDaysFromNow) {
        stats.upcoming_failures++;
      }
    });

    if (scores.length > 0) {
      stats.average_failure_probability = totalFailureProbability / scores.length;
      stats.average_confidence_level = totalConfidence / scores.length;
    }

    // Calculate averages for model versions
    Object.keys(stats.by_model_version).forEach(version => {
      const model = stats.by_model_version[version];
      if (model.count > 0) {
        model.average_failure_probability = model.total_failure_probability / model.count;
      }
    });

    stats.assets_with_predictions = stats.assets_with_predictions.size;

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching predictive maintenance statistics',
      error: error.message
    });
  }
};

// Get recent predictions
const getRecentPredictions = async (req, res) => {
  try {
    const { days = 7, limit = 100 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const scores = await PredictiveMaintenanceScore.find({
      prediction_date: { $gte: cutoffDate }
    })
      .populate('asset_id', 'asset_tag asset_name asset_status asset_type_id')
      .sort({ prediction_date: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: scores.length,
      data: scores
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent predictions',
      error: error.message
    });
  }
};

module.exports = {
  getAllPredictiveMaintenanceScores,
  getPredictiveMaintenanceScoreById,
  createPredictiveMaintenanceScore,
  updatePredictiveMaintenanceScore,
  deletePredictiveMaintenanceScore,
  getPredictiveMaintenanceScoresByAsset,
  getHighRiskAssets,
  getAssetsWithUpcomingFailures,
  getLatestPredictionsByAsset,
  getPredictiveMaintenanceStatistics,
  getRecentPredictions
};

