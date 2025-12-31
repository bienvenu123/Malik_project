const ApprovalWorkflow = require('../models/ApprovalWorkflow');
const Asset = require('../models/Asset');
const User = require('../models/User');

// Get all approval workflows
const getAllApprovalWorkflows = async (req, res) => {
  try {
    const {
      request_type,
      asset_id,
      requested_by_user_id,
      approver_user_id,
      status,
      start_date,
      end_date,
      page = 1,
      limit = 10,
      sort = '-requested_at'
    } = req.query;

    const query = {};

    // Build query filters
    if (request_type) query.request_type = request_type;
    if (asset_id) query.asset_id = asset_id;
    if (requested_by_user_id) query.requested_by_user_id = requested_by_user_id;
    if (approver_user_id) query.approver_user_id = approver_user_id;
    if (status) query.status = status;

    // Date range filter
    if (start_date || end_date) {
      query.requested_at = {};
      if (start_date) query.requested_at.$gte = new Date(start_date);
      if (end_date) query.requested_at.$lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const workflows = await ApprovalWorkflow.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status current_location_id')
      .populate('requested_by_user_id', 'full_name email username')
      .populate('approver_user_id', 'full_name email username')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await ApprovalWorkflow.countDocuments(query);

    res.status(200).json({
      success: true,
      count: workflows.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: workflows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching approval workflows',
      error: error.message
    });
  }
};

// Get approval workflow by ID
const getApprovalWorkflowById = async (req, res) => {
  try {
    const workflow = await ApprovalWorkflow.findById(req.params.id)
      .populate('asset_id', 'asset_tag asset_name asset_status current_location_id condition')
      .populate('requested_by_user_id', 'full_name email username role_id department_id')
      .populate('approver_user_id', 'full_name email username role_id department_id');
    
    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Approval workflow not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: workflow
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching approval workflow',
      error: error.message
    });
  }
};

// Create new approval workflow
const createApprovalWorkflow = async (req, res) => {
  try {
    const {
      request_type,
      asset_id,
      requested_by_user_id,
      approver_user_id,
      request_details,
      comments
    } = req.body;

    // Validate requested_by_user exists
    const requester = await User.findById(requested_by_user_id);
    if (!requester) {
      return res.status(400).json({
        success: false,
        message: 'Requesting user not found'
      });
    }

    // Validate approver exists
    const approver = await User.findById(approver_user_id);
    if (!approver) {
      return res.status(400).json({
        success: false,
        message: 'Approver user not found'
      });
    }

    // Validate asset exists if provided
    if (asset_id) {
      const asset = await Asset.findById(asset_id);
      if (!asset) {
        return res.status(400).json({
          success: false,
          message: 'Asset not found'
        });
      }
    }

    // Prevent self-approval
    if (requested_by_user_id === approver_user_id) {
      return res.status(400).json({
        success: false,
        message: 'User cannot approve their own request'
      });
    }

    const workflow = new ApprovalWorkflow({
      request_type,
      asset_id: asset_id || null,
      requested_by_user_id,
      approver_user_id,
      status: 'pending',
      request_details: request_details || {},
      requested_at: new Date(),
      responded_at: null,
      comments: comments || null
    });

    const savedWorkflow = await workflow.save();
    
    const populatedWorkflow = await ApprovalWorkflow.findById(savedWorkflow._id)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('requested_by_user_id', 'full_name email username')
      .populate('approver_user_id', 'full_name email username');

    res.status(201).json({
      success: true,
      message: 'Approval workflow created successfully',
      data: populatedWorkflow
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating approval workflow',
      error: error.message
    });
  }
};

// Update approval workflow
const updateApprovalWorkflow = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Set responded_at if status is being changed from pending
    if (updateData.status && updateData.status !== 'pending') {
      const currentWorkflow = await ApprovalWorkflow.findById(id);
      if (currentWorkflow && currentWorkflow.status === 'pending' && !updateData.responded_at) {
        updateData.responded_at = new Date();
      }
    }

    const workflow = await ApprovalWorkflow.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('requested_by_user_id', 'full_name email username')
      .populate('approver_user_id', 'full_name email username');

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Approval workflow not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Approval workflow updated successfully',
      data: workflow
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating approval workflow',
      error: error.message
    });
  }
};

// Delete approval workflow
const deleteApprovalWorkflow = async (req, res) => {
  try {
    const workflow = await ApprovalWorkflow.findByIdAndDelete(req.params.id);

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Approval workflow not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Approval workflow deleted successfully',
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting approval workflow',
      error: error.message
    });
  }
};

// Approve workflow
const approveWorkflow = async (req, res) => {
  try {
    const { id } = req.params;
    const { comments } = req.body;

    const workflow = await ApprovalWorkflow.findById(id);
    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Approval workflow not found'
      });
    }

    if (workflow.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Workflow is already ${workflow.status}`
      });
    }

    const updatedWorkflow = await ApprovalWorkflow.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'approved',
          responded_at: new Date(),
          comments: comments || workflow.comments
        }
      },
      { new: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('requested_by_user_id', 'full_name email username')
      .populate('approver_user_id', 'full_name email username');

    res.status(200).json({
      success: true,
      message: 'Workflow approved successfully',
      data: updatedWorkflow
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error approving workflow',
      error: error.message
    });
  }
};

// Reject workflow
const rejectWorkflow = async (req, res) => {
  try {
    const { id } = req.params;
    const { comments } = req.body;

    if (!comments) {
      return res.status(400).json({
        success: false,
        message: 'Comments are required when rejecting a workflow'
      });
    }

    const workflow = await ApprovalWorkflow.findById(id);
    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Approval workflow not found'
      });
    }

    if (workflow.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Workflow is already ${workflow.status}`
      });
    }

    const updatedWorkflow = await ApprovalWorkflow.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'rejected',
          responded_at: new Date(),
          comments
        }
      },
      { new: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('requested_by_user_id', 'full_name email username')
      .populate('approver_user_id', 'full_name email username');

    res.status(200).json({
      success: true,
      message: 'Workflow rejected successfully',
      data: updatedWorkflow
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error rejecting workflow',
      error: error.message
    });
  }
};

// Cancel workflow
const cancelWorkflow = async (req, res) => {
  try {
    const { id } = req.params;
    const { comments } = req.body;

    const workflow = await ApprovalWorkflow.findById(id);
    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Approval workflow not found'
      });
    }

    if (workflow.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel workflow that is already ${workflow.status}`
      });
    }

    const updatedWorkflow = await ApprovalWorkflow.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'cancelled',
          responded_at: new Date(),
          comments: comments || workflow.comments
        }
      },
      { new: true }
    )
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('requested_by_user_id', 'full_name email username')
      .populate('approver_user_id', 'full_name email username');

    res.status(200).json({
      success: true,
      message: 'Workflow cancelled successfully',
      data: updatedWorkflow
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error cancelling workflow',
      error: error.message
    });
  }
};

// Get pending workflows for an approver
const getPendingWorkflowsForApprover = async (req, res) => {
  try {
    const { approver_user_id } = req.params;
    const { request_type, limit = 50 } = req.query;

    const query = {
      approver_user_id,
      status: 'pending'
    };
    if (request_type) query.request_type = request_type;

    const workflows = await ApprovalWorkflow.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('requested_by_user_id', 'full_name email username')
      .sort({ requested_at: 1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: workflows.length,
      data: workflows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching pending workflows for approver',
      error: error.message
    });
  }
};

// Get workflows by requester
const getWorkflowsByRequester = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { status, request_type, limit = 50 } = req.query;

    const query = { requested_by_user_id: user_id };
    if (status) query.status = status;
    if (request_type) query.request_type = request_type;

    const workflows = await ApprovalWorkflow.find(query)
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('approver_user_id', 'full_name email username')
      .sort({ requested_at: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: workflows.length,
      data: workflows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching workflows by requester',
      error: error.message
    });
  }
};

// Get workflows by asset
const getWorkflowsByAsset = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { status, request_type } = req.query;

    const query = { asset_id };
    if (status) query.status = status;
    if (request_type) query.request_type = request_type;

    const workflows = await ApprovalWorkflow.find(query)
      .populate('requested_by_user_id', 'full_name email username')
      .populate('approver_user_id', 'full_name email username')
      .sort({ requested_at: -1 });
    
    res.status(200).json({
      success: true,
      count: workflows.length,
      data: workflows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching workflows by asset',
      error: error.message
    });
  }
};

// Get approval workflow statistics
const getApprovalWorkflowStatistics = async (req, res) => {
  try {
    const { approver_user_id, requested_by_user_id, start_date, end_date } = req.query;

    const query = {};
    if (approver_user_id) query.approver_user_id = approver_user_id;
    if (requested_by_user_id) query.requested_by_user_id = requested_by_user_id;
    if (start_date || end_date) {
      query.requested_at = {};
      if (start_date) query.requested_at.$gte = new Date(start_date);
      if (end_date) query.requested_at.$lte = new Date(end_date);
    }

    const workflows = await ApprovalWorkflow.find(query);

    const stats = {
      total_workflows: workflows.length,
      by_status: {
        pending: 0,
        approved: 0,
        rejected: 0,
        cancelled: 0
      },
      by_type: {},
      approval_rate: 0,
      average_response_time_hours: 0
    };

    let totalResponseTime = 0;
    let respondedCount = 0;

    workflows.forEach(workflow => {
      // Count by status
      if (stats.by_status[workflow.status] !== undefined) {
        stats.by_status[workflow.status]++;
      }

      // Count by type
      if (!stats.by_type[workflow.request_type]) {
        stats.by_type[workflow.request_type] = {
          total: 0,
          approved: 0,
          rejected: 0,
          pending: 0
        };
      }
      stats.by_type[workflow.request_type].total++;
      if (workflow.status === 'approved') stats.by_type[workflow.request_type].approved++;
      if (workflow.status === 'rejected') stats.by_type[workflow.request_type].rejected++;
      if (workflow.status === 'pending') stats.by_type[workflow.request_type].pending++;

      // Calculate response time
      if (workflow.responded_at && workflow.requested_at) {
        const diffMs = workflow.responded_at - workflow.requested_at;
        const diffHours = diffMs / (1000 * 60 * 60);
        totalResponseTime += diffHours;
        respondedCount++;
      }
    });

    const totalResponded = stats.by_status.approved + stats.by_status.rejected + stats.by_status.cancelled;
    if (totalResponded > 0) {
      stats.approval_rate = (stats.by_status.approved / totalResponded) * 100;
    }

    if (respondedCount > 0) {
      stats.average_response_time_hours = totalResponseTime / respondedCount;
    }

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching approval workflow statistics',
      error: error.message
    });
  }
};

// Get recent workflows
const getRecentWorkflows = async (req, res) => {
  try {
    const { days = 7, limit = 100 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const workflows = await ApprovalWorkflow.find({
      requested_at: { $gte: cutoffDate }
    })
      .populate('asset_id', 'asset_tag asset_name asset_status')
      .populate('requested_by_user_id', 'full_name email username')
      .populate('approver_user_id', 'full_name email username')
      .sort({ requested_at: -1 })
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: workflows.length,
      data: workflows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching recent workflows',
      error: error.message
    });
  }
};

module.exports = {
  getAllApprovalWorkflows,
  getApprovalWorkflowById,
  createApprovalWorkflow,
  updateApprovalWorkflow,
  deleteApprovalWorkflow,
  approveWorkflow,
  rejectWorkflow,
  cancelWorkflow,
  getPendingWorkflowsForApprover,
  getWorkflowsByRequester,
  getWorkflowsByAsset,
  getApprovalWorkflowStatistics,
  getRecentWorkflows
};

