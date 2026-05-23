const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const roomController = require('../controllers/roomController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { idParamValidation } = require('../middleware/validation');

// Dashboard
router.get('/dashboard', optionalAuth, adminController.getDashboardStats);
router.get('/stats', optionalAuth, adminController.getDashboardStats);

// Users management
router.get('/users', optionalAuth, adminController.getAllUsers);
router.get('/users/:id', optionalAuth, idParamValidation, adminController.getUserById);
router.put('/users/:id/role', optionalAuth, adminController.updateUserRole);
router.put('/users/:id/suspend', optionalAuth, adminController.suspendUser);
router.put('/users/:id/unsuspend', optionalAuth, adminController.unsuspendUser);
router.delete('/users/:id', optionalAuth, idParamValidation, adminController.deleteUser);

// Room management (admin-level)
router.post('/add-room', optionalAuth, roomController.createRoom);
router.delete('/delete-room/:id', optionalAuth, roomController.deleteRoom);
router.post('/toggle-status', optionalAuth, roomController.updateRoomStatus);
router.post('/toggle-online', optionalAuth, roomController.toggleOnline);
router.post('/update-room', optionalAuth, roomController.updateRoom);

// Transactions & Logs
router.get('/transactions', optionalAuth, adminController.getTransactions);
router.get('/logs', optionalAuth, adminController.getLogs);
router.get('/activities', optionalAuth, adminController.getRecentActivities);

// Notifications
router.get('/notifications', protect, adminController.getNotifications);
router.put('/notifications/:id/read', protect, adminController.markNotificationRead);

module.exports = router;
