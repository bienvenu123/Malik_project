const express = require('express');
const connectDB = require('./config/db');

// Initialize Express app
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Connect to MongoDB
connectDB();

// Import routes
const userRoutes = require('./routes/userRoutes');
const roleRoutes = require('./routes/roleRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const assetRoutes = require('./routes/assetRoutes');
const assetTypeRoutes = require('./routes/assetTypeRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const locationRoutes = require('./routes/locationRoutes');
const assetLocationHistoryRoutes = require('./routes/assetLocationHistoryRoutes');
const rfidReaderRoutes = require('./routes/rfidReaderRoutes');
const maintenanceScheduleRoutes = require('./routes/maintenanceScheduleRoutes');
const maintenanceHistoryRoutes = require('./routes/maintenanceHistoryRoutes');
const assetLifecycleEventRoutes = require('./routes/assetLifecycleEventRoutes');
const anomalyDetectionRoutes = require('./routes/anomalyDetectionRoutes');
const securityAlertRoutes = require('./routes/securityAlertRoutes');
const accessLogRoutes = require('./routes/accessLogRoutes');
const assetUtilizationMetricRoutes = require('./routes/assetUtilizationMetricRoutes');
const predictiveMaintenanceScoreRoutes = require('./routes/predictiveMaintenanceScoreRoutes');
const depreciationRecordRoutes = require('./routes/depreciationRecordRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const approvalWorkflowRoutes = require('./routes/approvalWorkflowRoutes');
const systemSettingRoutes = require('./routes/systemSettingRoutes');
const aiModelConfigurationRoutes = require('./routes/aiModelConfigurationRoutes');

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/asset-types', assetTypeRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/asset-location-history', assetLocationHistoryRoutes);
app.use('/api/rfid-readers', rfidReaderRoutes);
app.use('/api/maintenance-schedules', maintenanceScheduleRoutes);
app.use('/api/maintenance-history', maintenanceHistoryRoutes);
app.use('/api/asset-lifecycle-events', assetLifecycleEventRoutes);
app.use('/api/anomaly-detections', anomalyDetectionRoutes);
app.use('/api/security-alerts', securityAlertRoutes);
app.use('/api/access-logs', accessLogRoutes);
app.use('/api/asset-utilization-metrics', assetUtilizationMetricRoutes);
app.use('/api/predictive-maintenance-scores', predictiveMaintenanceScoreRoutes);
app.use('/api/depreciation-records', depreciationRecordRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/approval-workflows', approvalWorkflowRoutes);
app.use('/api/system-settings', systemSettingRoutes);
app.use('/api/ai-model-configurations', aiModelConfigurationRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Maliki Asset Management API',
    version: '1.0.0',
    status: 'running'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

module.exports = app;

