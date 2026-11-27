const express = require('express');
const { 
  applyJob, 
  getUserApplications, 
  getJobApplications, 
  getAllApplications,
  updateApplicationStatus, 
  downloadResume 
} = require('../controllers/applicationController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/applications/apply', authenticateToken, applyJob);
router.get('/applications/all', authenticateToken, getAllApplications);
router.get('/applications', authenticateToken, getUserApplications);
router.get('/jobs/:jobId/applications', authenticateToken, getJobApplications);
router.put('/applications/:applicationId/status', authenticateToken, updateApplicationStatus);
router.get('/resume/:filename', downloadResume);

module.exports = router;
