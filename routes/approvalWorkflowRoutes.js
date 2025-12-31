const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/approvalWorkflowController');

// Get all approval workflows (with filters via query params)
router.get('/', getAllApprovalWorkflows);

// Get recent workflows
router.get('/recent', getRecentWorkflows);

// Get approval workflow statistics
router.get('/statistics', getApprovalWorkflowStatistics);

// Get pending workflows for an approver
router.get('/approver/:approver_user_id/pending', getPendingWorkflowsForApprover);

// Get workflows by requester
router.get('/requester/:user_id', getWorkflowsByRequester);

// Get workflows by asset
router.get('/asset/:asset_id', getWorkflowsByAsset);

// Get approval workflow by ID
router.get('/:id', getApprovalWorkflowById);

// Create new approval workflow
router.post('/', createApprovalWorkflow);

// Update approval workflow
router.put('/:id', updateApprovalWorkflow);
router.patch('/:id', updateApprovalWorkflow);

// Approve workflow
router.patch('/:id/approve', approveWorkflow);

// Reject workflow
router.patch('/:id/reject', rejectWorkflow);

// Cancel workflow
router.patch('/:id/cancel', cancelWorkflow);

// Delete approval workflow
router.delete('/:id', deleteApprovalWorkflow);

module.exports = router;

