const { pool } = require('../config/database');

const getUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const connection = await pool.getConnection();

    const [users] = await connection.execute(
      'SELECT id, name, email, qualification, phone, city, registered_at FROM users WHERE id = ?',
      [userId]
    );

    connection.release();

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({ success: true, user: users[0] });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

// Get all users (for admin panel)
const getAllUsers = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [users] = await connection.execute(
      'SELECT id, name, email, qualification, phone, city, registered_at FROM users ORDER BY registered_at DESC'
    );

    connection.release();

    console.log('[getAllUsers] Retrieved', users.length, 'users');

    return res.json({
      success: true,
      users: users.map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        qualification: u.qualification,
        phone: u.phone,
        city: u.city,
        registeredAt: u.registered_at
      }))
    });
  } catch (error) {
    console.error('Get all users error:', error);
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
};

const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, qualification, phone, city } = req.body;

    const connection = await pool.getConnection();
    
    await connection.execute(
      'UPDATE users SET name = ?, qualification = ?, phone = ?, city = ? WHERE id = ?',
      [name, qualification, phone, city, userId]
    );

    connection.release();

    return res.json({ success: true, message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ error: 'Failed to update profile' });
  }
};

// Get today's login count
const getTodayLoginCount = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [result] = await connection.execute(
      `SELECT COUNT(*) as count FROM users 
       WHERE DATE(login_time) = CURDATE() AND login_time IS NOT NULL`
    );

    connection.release();

    return res.json({ 
      success: true, 
      loginCount: result[0]?.count || 0 
    });
  } catch (error) {
    console.error('Get today login count error:', error);
    return res.status(500).json({ error: 'Failed to fetch login count' });
  }
};

// Get today's logout count
const getTodayLogoutCount = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [result] = await connection.execute(
      `SELECT COUNT(*) as count FROM users 
       WHERE DATE(logout_time) = CURDATE() AND logout_time IS NOT NULL`
    );

    connection.release();

    return res.json({ 
      success: true, 
      logoutCount: result[0]?.count || 0 
    });
  } catch (error) {
    console.error('Get today logout count error:', error);
    return res.status(500).json({ error: 'Failed to fetch logout count' });
  }
};

// Get today's registration count
const getTodayRegistrationCount = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [result] = await connection.execute(
      `SELECT COUNT(*) as count FROM users 
       WHERE DATE(registered_at) = CURDATE()`
    );

    connection.release();

    return res.json({ 
      success: true, 
      registrationCount: result[0]?.count || 0 
    });
  } catch (error) {
    console.error('Get today registration count error:', error);
    return res.status(500).json({ error: 'Failed to fetch registration count' });
  }
};

// Get today's activity statistics
const getTodayActivityStats = async (req, res) => {
  try {
    const connection = await pool.getConnection();
    console.log('[Activity Stats] Fetching today\'s stats...');

    // Get registration count
    const [registrationResult] = await connection.execute(
      `SELECT COUNT(*) as count FROM users 
       WHERE DATE(registered_at) = CURDATE()`
    );
    console.log('[Activity Stats] Registrations:', registrationResult[0]?.count);

    // Get login count
    const [loginResult] = await connection.execute(
      `SELECT COUNT(*) as count FROM users 
       WHERE DATE(login_time) = CURDATE() AND login_time IS NOT NULL`
    );
    console.log('[Activity Stats] Logins:', loginResult[0]?.count);

    // Get logout count
    const [logoutResult] = await connection.execute(
      `SELECT COUNT(*) as count FROM users 
       WHERE DATE(logout_time) = CURDATE() AND logout_time IS NOT NULL`
    );
    console.log('[Activity Stats] Logouts:', logoutResult[0]?.count);

    // Get today's new applications
    const [applicationsResult] = await connection.execute(
      `SELECT COUNT(*) as count FROM applications 
       WHERE DATE(applied_date) = CURDATE()`
    );
    console.log('[Activity Stats] Applications:', applicationsResult[0]?.count);

    connection.release();

    const response = {
      success: true,
      registrationCount: registrationResult[0]?.count || 0,
      loginCount: loginResult[0]?.count || 0,
      logoutCount: logoutResult[0]?.count || 0,
      applicationCount: applicationsResult[0]?.count || 0
    };
    
    console.log('[Activity Stats] Returning:', response);
    return res.json(response);
  } catch (error) {
    console.error('Get today activity stats error:', error);
    return res.status(500).json({ error: 'Failed to fetch activity statistics' });
  }
};

// Get user activity log with login/logout details
const getUserActivityLog = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    console.log('[getUserActivityLog] Fetching activity...');

    // Get all users with login/logout info today
    const [users] = await connection.execute(
      `SELECT id, name, email, login_time, logout_time 
       FROM users 
       WHERE DATE(login_time) = CURDATE() OR DATE(logout_time) = CURDATE()
       ORDER BY COALESCE(login_time, logout_time) DESC`
    );

    connection.release();

    console.log('[getUserActivityLog] Found', users.length, 'users with activity');

    // Format the data - create separate records for login and logout events
    const activities = [];
    
    users.forEach(user => {
      // Add login event if it happened today
      if (user.login_time && new Date(user.login_time).toDateString() === new Date().toDateString()) {
        activities.push({
          userId: user.id,
          userName: user.name,
          email: user.email,
          type: 'login',
          timestamp: user.login_time,
          time: new Date(user.login_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
        });
      }
      
      // Add logout event if it happened today
      if (user.logout_time && new Date(user.logout_time).toDateString() === new Date().toDateString()) {
        activities.push({
          userId: user.id,
          userName: user.name,
          email: user.email,
          type: 'logout',
          timestamp: user.logout_time,
          time: new Date(user.logout_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
        });
      }
    });

    // Sort by timestamp descending
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    console.log('[getUserActivityLog] Returning', activities.length, 'activity records');

    return res.json({
      success: true,
      activities: activities
    });
  } catch (error) {
    console.error('Get user activity log error:', error);
    return res.status(500).json({ error: 'Failed to fetch activity log' });
  }
};

module.exports = { 
  getUserProfile, 
  updateUserProfile,
  getAllUsers,
  getTodayLoginCount,
  getTodayLogoutCount,
  getTodayRegistrationCount,
  getTodayActivityStats,
  getUserActivityLog
};
