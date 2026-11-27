const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/database');

const getAllJobs = async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [jobs] = await connection.execute('SELECT * FROM jobs');
    connection.release();

    return res.json({ success: true, jobs });
  } catch (error) {
    console.error('Get jobs error:', error);
    return res.status(500).json({ error: 'Failed to fetch jobs' });
  }
};

const getJobById = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();
    const [jobs] = await connection.execute('SELECT * FROM jobs WHERE id = ?', [id]);
    connection.release();

    if (jobs.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Parse JSON requirements if string
    const job = jobs[0];
    if (typeof job.requirements === 'string') {
      try {
        job.requirements = JSON.parse(job.requirements);
      } catch (e) {
        job.requirements = [];
      }
    } else if (!Array.isArray(job.requirements)) {
      job.requirements = [];
    }

    return res.json({ success: true, job });
  } catch (error) {
    console.error('Get job error:', error);
    return res.status(500).json({ error: 'Failed to fetch job' });
  }
};

const createJob = async (req, res) => {
  try {
    const { title, company, location, type, salary, description, requirements, requiredQualification, category, companyDescription } = req.body;
    const userId = req.user.id;

    if (!title || !company || !location) {
      return res.status(400).json({ error: 'Title, company, and location are required' });
    }

    const connection = await pool.getConnection();
    const id = uuidv4();
    const posted = new Date().toISOString().slice(0, 19).replace('T', ' ');

    await connection.execute(
      'INSERT INTO jobs (id, title, company, company_description, location, type, salary, description, requirements, required_qualification, posted, status, category, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id, 
        title, 
        company, 
        companyDescription || null,
        location, 
        type || 'Full-time', 
        salary || null, 
        description || '', 
        JSON.stringify(requirements || []),
        requiredQualification || null, 
        posted, 
        'active', 
        category || '', 
        userId
      ]
    );

    connection.release();

    return res.status(201).json({ 
      success: true, 
      message: 'Job created successfully',
      job: { id, title, company, location, type }
    });
  } catch (error) {
    console.error('Create job error:', error);
    return res.status(500).json({ error: 'Failed to create job' });
  }
};

const updateJob = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, company, location, type, salary, description, status } = req.body;
    const userId = req.user.id;

    const connection = await pool.getConnection();
    
    // Check if job belongs to user or user is admin
    const [jobs] = await connection.execute('SELECT created_by FROM jobs WHERE id = ?', [id]);
    if (jobs.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Job not found' });
    }

    if (jobs[0].created_by !== userId) {
      connection.release();
      return res.status(403).json({ error: 'Not authorized to update this job' });
    }

    await connection.execute(
      'UPDATE jobs SET title = ?, company = ?, location = ?, type = ?, salary = ?, description = ?, status = ? WHERE id = ?',
      [title, company, location, type, salary, description, status, id]
    );

    connection.release();

    return res.json({ success: true, message: 'Job updated successfully' });
  } catch (error) {
    console.error('Update job error:', error);
    return res.status(500).json({ error: 'Failed to update job' });
  }
};

const deleteJob = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const connection = await pool.getConnection();
    
    // Check if job belongs to user
    const [jobs] = await connection.execute('SELECT created_by FROM jobs WHERE id = ?', [id]);
    if (jobs.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Job not found' });
    }

    if (jobs[0].created_by !== userId) {
      connection.release();
      return res.status(403).json({ error: 'Not authorized to delete this job' });
    }

    await connection.execute('DELETE FROM jobs WHERE id = ?', [id]);
    connection.release();

    return res.json({ success: true, message: 'Job deleted successfully' });
  } catch (error) {
    console.error('Delete job error:', error);
    return res.status(500).json({ error: 'Failed to delete job' });
  }
};

module.exports = { getAllJobs, getJobById, createJob, updateJob, deleteJob };
