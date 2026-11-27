-- Create the job_portal database
CREATE DATABASE IF NOT EXISTS job_portal;
USE job_portal;

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  qualification VARCHAR(255),
  phone VARCHAR(20),
  city VARCHAR(100),
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  login_time TIMESTAMP NULL,
  logout_time TIMESTAMP NULL,
  last_active TIMESTAMP NULL,
  INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create jobs table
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
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_status (status),
  INDEX idx_category (category),
  INDEX idx_location (location),
  INDEX idx_created_by (created_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create applications table
CREATE TABLE IF NOT EXISTS applications (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36),
  job_id VARCHAR(36),
  cgpa VARCHAR(10),
  resume VARCHAR(500),
  other_qualifications TEXT,
  applied_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  UNIQUE KEY unique_application (user_id, job_id),
  INDEX idx_user_id (user_id),
  INDEX idx_job_id (job_id),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sample data (optional - comment out if you don't want sample data)
INSERT INTO users (id, name, email, password, qualification, phone, city, registered_at) VALUES 
('user-1', 'John Doe', 'john@example.com', '$2a$10$abcdefghijklmnopqrstuvwxyz', 'B.Tech in Computer Science', '9876543210', 'Bangalore', NOW()),
('user-2', 'Jane Smith', 'jane@example.com', '$2a$10$abcdefghijklmnopqrstuvwxyz', 'B.Tech in Electrical Engineering', '9876543211', 'Mumbai', NOW()),
('user-3', 'Tech Company HR', 'hr@techcorp.com', '$2a$10$abcdefghijklmnopqrstuvwxyz', 'MBA', '9876543212', 'Bangalore', NOW());

INSERT INTO jobs (id, title, company, company_description, location, type, salary, description, requirements, required_qualification, posted, status, category, created_by) VALUES
('job-1', 'Senior Software Engineer', 'TechCorp', 'Leading tech company', 'Bangalore', 'Full-time', '₹20-30 LPA', 'We are looking for experienced software engineers', '["5+ years experience", "Strong in Java/Python", "System design knowledge"]', 'B.Tech in Computer Science', NOW(), 'active', 'Engineering', 'user-3'),
('job-2', 'Frontend Developer', 'WebSoft', 'Web development company', 'Mumbai', 'Full-time', '₹15-22 LPA', 'Join our frontend team', '["React expertise", "HTML/CSS", "TypeScript"]', 'B.Tech in Computer Science', NOW(), 'active', 'Development', 'user-3'),
('job-3', 'Data Analyst', 'DataSys', 'Data analytics firm', 'Bangalore', 'Remote', '₹12-18 LPA', 'Analyze large datasets', '["SQL", "Python", "Excel"]', 'B.Tech in Computer Science', NOW(), 'active', 'Analytics', 'user-3');

-- Display confirmation
SELECT '✓ Database setup completed successfully!' AS status;
SELECT COUNT(*) as users_count FROM users;
SELECT COUNT(*) as jobs_count FROM jobs;
SELECT COUNT(*) as applications_count FROM applications;
