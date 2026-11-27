const express = require('express');
const { getAllJobs, getJobById, createJob, updateJob, deleteJob } = require('../controllers/jobController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/jobs', getAllJobs);
router.get('/jobs/:id', getJobById);
router.post('/jobs', authenticateToken, createJob);
router.put('/jobs/:id', authenticateToken, updateJob);
router.delete('/jobs/:id', authenticateToken, deleteJob);

module.exports = router;
