const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

const register = async (req, res) => {
  try {
    const { name, email, password, qualification, phone, city } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const connection = await pool.getConnection();
    
    // Check if user exists
    const [existingUser] = await connection.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUser.length > 0) {
      connection.release();
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = uuidv4();
    const registeredAt = new Date().toISOString().slice(0, 19).replace('T', ' ');

    await connection.execute(
      'INSERT INTO users (id, name, email, password, qualification, phone, city, registered_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, name, email, hashedPassword, qualification || null, phone || null, city || null, registeredAt]
    );

    connection.release();

    const token = jwt.sign({ id, email }, process.env.JWT_SECRET, { expiresIn: '24h' });

    return res.status(201).json({ 
      success: true, 
      message: 'User registered successfully',
      token,
      user: { id, name, email, qualification, city }
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Registration failed' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const connection = await pool.getConnection();
    const [users] = await connection.execute('SELECT * FROM users WHERE email = ?', [email]);
    
    if (users.length === 0) {
      connection.release();
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      connection.release();
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '24h' });
    
    // Update login time
    await connection.execute('UPDATE users SET login_time = NOW() WHERE id = ?', [user.id]);
    connection.release();

    return res.json({ 
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        qualification: user.qualification,
        city: user.city
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Login failed' });
  }
};

const logout = async (req, res) => {
  try {
    const userId = req.user.id;
    const connection = await pool.getConnection();
    
    // Update logout time
    await connection.execute('UPDATE users SET logout_time = NOW() WHERE id = ?', [userId]);
    connection.release();

    return res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({ error: 'Logout failed' });
  }
};

const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      return res.status(503).json({ error: 'Admin login is not configured' });
    }

    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      const token = jwt.sign({ id: 'admin', email: ADMIN_EMAIL, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '24h' });
      
      return res.json({ 
        success: true,
        token,
        user: {
          id: 'admin',
          name: 'Admin',
          email: ADMIN_EMAIL,
          role: 'admin'
        }
      });
    } else {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }
  } catch (error) {
    console.error('Admin login error:', error);
    return res.status(500).json({ error: 'Admin login failed' });
  }
};

module.exports = { register, login, logout, adminLogin };
