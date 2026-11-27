const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/database');
const fs = require('fs');
const path = require('path');

const applyJob = async (req, res) => {
  try {
    const jobId = req.body.jobId || req.body.job_id;
    const cgpa = req.body.cgpa;
    const resume = req.body.resume;
    const otherQualifications = req.body.otherQualifications || req.body.other_qualifications;
    const userId = req.user.id;

    if (!jobId) {
      return res.status(400).json({ error: 'Job ID is required' });
    }

    const connection = await pool.getConnection();

    // Check if job exists
    const [jobs] = await connection.execute('SELECT id FROM jobs WHERE id = ?', [jobId]);
    if (jobs.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Job not found' });
    }

    // Check if already applied
    const [existingApplication] = await connection.execute(
      'SELECT id FROM applications WHERE user_id = ? AND job_id = ?',
      [userId, jobId]
    );

    if (existingApplication.length > 0) {
      connection.release();
      return res.status(409).json({ error: 'Already applied to this job' });
    }

    const id = uuidv4();
    const appliedDate = new Date().toISOString().slice(0, 19).replace('T', ' ');

    let finalResumeUrl = resume || null;

    if (req.body.resumeFileBase64 && req.body.resumeFilename) {
      const base64Data = req.body.resumeFileBase64.replace(/^data:([A-Za-z-+/]+);base64,/, '');
      const uniqueName = `${Date.now()}-${req.body.resumeFilename.replace(/\s+/g, '-')}`;
      
      const uploadDir = path.join(__dirname, '../../public/uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const filePath = path.join(uploadDir, uniqueName);
      fs.writeFileSync(filePath, base64Data, 'base64');
      
      finalResumeUrl = uniqueName;
    }

    await connection.execute(
      'INSERT INTO applications (id, user_id, job_id, cgpa, resume, other_qualifications, applied_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, userId, jobId, cgpa || null, finalResumeUrl, otherQualifications || null, appliedDate]
    );

    // Update applicants count
    await connection.execute('UPDATE jobs SET applicants = applicants + 1 WHERE id = ?', [jobId]);

    connection.release();

    return res.status(201).json({ 
      success: true, 
      message: 'Application submitted successfully',
      application: { id, userId, jobId, appliedDate, status: 'pending' }
    });
  } catch (error) {
    console.error('Apply job error:', error);
    return res.status(500).json({ error: 'Failed to apply for job' });
  }
};

const getUserApplications = async (req, res) => {
  try {
    const userId = req.user.id;
    const connection = await pool.getConnection();

    const [applications] = await connection.execute(
      `SELECT a.id, a.user_id, a.job_id, a.cgpa, a.resume, a.other_qualifications, a.applied_date, a.status, 
              j.title, j.company, j.location, j.salary
       FROM applications a
       JOIN jobs j ON a.job_id = j.id
       WHERE a.user_id = ?`,
      [userId]
    );

    connection.release();

    return res.json({ success: true, applications });
  } catch (error) {
    console.error('Get applications error:', error);
    return res.status(500).json({ error: 'Failed to fetch applications' });
  }
};

const getJobApplications = async (req, res) => {
  try {
    const { jobId } = req.params;
    const userId = req.user.id;
    const connection = await pool.getConnection();

    // Check if user owns this job
    const [jobs] = await connection.execute('SELECT created_by FROM jobs WHERE id = ?', [jobId]);
    if (jobs.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Job not found' });
    }

    if (jobs[0].created_by !== userId) {
      connection.release();
      return res.status(403).json({ error: 'Not authorized to view applications' });
    }

    const [applications] = await connection.execute(
      `SELECT a.id, a.user_id, a.cgpa, a.resume, a.other_qualifications, a.applied_date, a.status, 
              u.name, u.email, u.qualification, u.phone, u.city
       FROM applications a
       JOIN users u ON a.user_id = u.id
       WHERE a.job_id = ?`,
      [jobId]
    );

    connection.release();

    return res.json({ success: true, applications });
  } catch (error) {
    console.error('Get job applications error:', error);
    return res.status(500).json({ error: 'Failed to fetch applications' });
  }
};

const getAllApplications = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [applications] = await connection.execute(
      `SELECT a.id, a.user_id, a.job_id, a.cgpa, a.resume, a.other_qualifications, a.applied_date, a.status, 
              u.name, u.email, u.qualification, u.phone, u.city,
              j.title as job_title, j.company, j.location
       FROM applications a
       JOIN users u ON a.user_id = u.id
       JOIN jobs j ON a.job_id = j.id
       ORDER BY a.applied_date DESC`
    );

    connection.release();

    return res.json({ success: true, applications });
  } catch (error) {
    console.error('Get all applications error:', error);
    return res.status(500).json({ error: 'Failed to fetch applications' });
  }
};

const updateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status } = req.body;
    const userId = req.user.id;

    if (!['pending', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const connection = await pool.getConnection();

    // Get application and verify ownership
    const [applications] = await connection.execute(
      `SELECT a.id, j.created_by FROM applications a
       JOIN jobs j ON a.job_id = j.id
       WHERE a.id = ?`,
      [applicationId]
    );

    if (applications.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Application not found' });
    }

    if (applications[0].created_by !== userId) {
      connection.release();
      return res.status(403).json({ error: 'Not authorized to update application' });
    }

    await connection.execute(
      'UPDATE applications SET status = ? WHERE id = ?',
      [status, applicationId]
    );

    connection.release();

    return res.json({ success: true, message: 'Application status updated' });
  } catch (error) {
    console.error('Update application error:', error);
    return res.status(500).json({ error: 'Failed to update application' });
  }
};

const downloadResume = async (req, res) => {
  try {
    const { filename } = req.params;
    
    // Security: prevent directory traversal
    if (filename.includes('..') || filename.includes('/')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    const filePath = path.join(__dirname, '../../public/uploads', filename);
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      console.error(`File not found: ${filePath}`);
      return res.status(404).json({ error: 'Resume not found' });
    }

    // Set appropriate headers for PDF/document viewing
    const ext = path.extname(filename).toLowerCase();
    let contentType = 'application/octet-stream';
    
    if (ext === '.pdf') {
      contentType = 'application/pdf';
    } else if (ext === '.doc') {
      contentType = 'application/msword';
    } else if (ext === '.docx') {
      contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }

    // Set headers and stream the file
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.on('error', (error) => {
      console.error('Stream error:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to download resume' });
      }
    });
    fileStream.pipe(res);
  } catch (error) {
    console.error('Download resume error:', error);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Failed to download resume' });
    }
  }
};

module.exports = { 
  applyJob, 
  getUserApplications, 
  getJobApplications,
  getAllApplications,
  updateApplicationStatus,
  downloadResume
};
