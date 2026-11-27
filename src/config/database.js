const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const initializeDatabase = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('Connected to MySQL database');
    
    // Create users table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        qualification VARCHAR(255),
        phone VARCHAR(20),
        city VARCHAR(100),
        registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        login_time TIMESTAMP,
        logout_time TIMESTAMP,
        last_active TIMESTAMP
      )
    `);

    // Create jobs table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS jobs (
        id VARCHAR(36) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        company VARCHAR(255) NOT NULL,
        company_description TEXT,
        location VARCHAR(100),
        type ENUM('Full-time', 'Part-time', 'Contract', 'Remote'),
        salary VARCHAR(50),
        description TEXT,
        requirements JSON,
        required_qualification VARCHAR(255),
        posted TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('active', 'closed', 'draft') DEFAULT 'active',
        category VARCHAR(100),
        applicants INT DEFAULT 0,
        created_by VARCHAR(36),
        FOREIGN KEY (created_by) REFERENCES users(id)
      )
    `);

    // Create applications table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS applications (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36),
        job_id VARCHAR(36),
        cgpa VARCHAR(10),
        resume VARCHAR(500),
        other_qualifications TEXT,
        applied_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (job_id) REFERENCES jobs(id),
        UNIQUE KEY unique_application (user_id, job_id)
      )
    `);

    // Ensure columns are added to existing DB
    try {
      await connection.execute(`
        ALTER TABLE applications 
        ADD COLUMN cgpa VARCHAR(10),
        ADD COLUMN resume VARCHAR(500),
        ADD COLUMN other_qualifications TEXT
      `);
      console.log('Added new columns to applications table');
    } catch (err) {
      if (err.code !== 'ER_DUP_FIELDNAME') {
         console.log('Error adding columns: ', err.message);
      }
    }

    connection.release();
    console.log('Database tables initialized');
  } catch (error) {
    console.error('Database initialization error:', error);
  }
};

module.exports = { pool, initializeDatabase };
