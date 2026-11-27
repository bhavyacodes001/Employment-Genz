const express = require('express');
const { register, login, logout, adminLogin } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/auth/register', register);
router.post('/auth/login', login);
router.post('/auth/logout', authenticateToken, logout);
router.post('/auth/admin/login', adminLogin);

module.exports = router;
