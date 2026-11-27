const express = require('express');
const { 
  getUserProfile, 
  updateUserProfile,
  getAllUsers,
  getTodayLoginCount,
  getTodayLogoutCount,
  getTodayRegistrationCount,
  getTodayActivityStats,
  getUserActivityLog
} = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/users/profile', authenticateToken, getUserProfile);
router.put('/users/profile', authenticateToken, updateUserProfile);

// Get all users (no auth required for admin panel)
router.get('/users/all', getAllUsers);

// Activity tracking endpoints (no auth required for stats)
router.get('/users/activity/today-logins', getTodayLoginCount);
router.get('/users/activity/today-logouts', getTodayLogoutCount);
router.get('/users/activity/today-registrations', getTodayRegistrationCount);
router.get('/users/activity/stats', getTodayActivityStats);
router.get('/users/activity/log', getUserActivityLog);

module.exports = router;
