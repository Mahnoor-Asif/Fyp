// jobs.js - Service Provider Backend
// Handles job operations for providers

import express from 'express';
import axios from 'axios';

const router = express.Router();

const SEEKER_API = process.env.SEEKER_API_URL || 'http://localhost:5000';

// ✅ GET all incoming job requests for display
router.get('/', async (req, res) => {
  try {
    console.log('📋 Fetching all job requests from seeker backend...');
    
    // Fetch all open bookings/jobs from seeker backend
    const response = await axios.get(`${SEEKER_API}/api/bookings`);
    const allJobs = response.data.data || [];

    // Filter only open jobs
    const openJobs = allJobs.filter(job => 
      job.status === 'open' || job.status === 'matched'
    );

    res.status(200).json({
      success: true,
      data: openJobs,
      count: openJobs.length
    });
  } catch (error) {
    console.error('❌ Error fetching jobs:', error.message);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch jobs',
      data: [] 
    });
  }
});

// ✅ GET available jobs for this provider (based on skills)
router.get('/available', async (req, res) => {
  try {
    const { providerId, skills } = req.query;

    if (!providerId) {
      return res.status(400).json({ success: false, message: 'Provider ID required' });
    }

    // Fetch all open jobs from seeker backend
    const response = await axios.get(`${SEEKER_API}/api/bookings`);
    const allJobs = response.data.data || [];

    // Filter jobs that match provider's skills
    const matchingJobs = allJobs.filter(job => {
      if (job.status !== 'open' && job.status !== 'matched') return false;
      
      // Simple skill matching - check if job category matches provider skills
      if (skills && job.category) {
        const skillList = JSON.parse(skills);
        return skillList.some(skill => 
          job.category.toLowerCase().includes(skill.toLowerCase())
        );
      }
      
      return true;
    });

    res.status(200).json({
      success: true,
      data: matchingJobs,
      count: matchingJobs.length
    });
  } catch (error) {
    console.error('Error fetching available jobs:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ✅ GET job details
router.get('/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;

    const response = await axios.get(`${SEEKER_API}/api/bookings/${jobId}`);
    
    res.status(200).json({
      success: true,
      data: response.data.data
    });
  } catch (error) {
    console.error('Error fetching job details:', error);
    res.status(500).json({ success: false, message: 'Job not found' });
  }
});

// ✅ Provider responds to job (accept/reject/counter-offer)
router.post('/:jobId/respond', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { providerId, providerName, providerPhone, providerRating, proposedPrice, action } = req.body;

    if (!providerId || !action) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    // Send response to seeker backend
    const response = await axios.post(
      `${SEEKER_API}/api/bookings/${jobId}/respond`,
      {
        providerId,
        providerName,
        providerPhone,
        providerRating,
        proposedPrice,
        action
      }
    );

    res.status(200).json({
      success: true,
      message: 'Response sent to seeker',
      data: response.data.data
    });
  } catch (error) {
    console.error('Error responding to job:', error);
    res.status(500).json({ success: false, message: 'Error sending response' });
  }
});

// ✅ Update job progress status
router.put('/:jobId/status', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { status, location } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: 'Status required' });
    }

    const response = await axios.put(
      `${SEEKER_API}/api/bookings/${jobId}/status`,
      {
        status,
        location
      }
    );

    res.status(200).json({
      success: true,
      message: 'Status updated',
      data: response.data.data
    });
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({ success: false, message: 'Error updating status' });
  }
});

// ✅ Provider accepts specific job (gets the booking confirmation)
router.post('/:jobId/accept', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { providerId, acceptedPrice } = req.body;

    if (!providerId) {
      return res.status(400).json({ success: false, message: 'Provider ID required' });
    }

    const response = await axios.put(
      `${SEEKER_API}/api/bookings/${jobId}/accept-provider`,
      {
        providerId,
        acceptedPrice
      }
    );

    res.status(200).json({
      success: true,
      message: 'Job accepted',
      data: response.data.data
    });
  } catch (error) {
    console.error('Error accepting job:', error);
    res.status(500).json({ success: false, message: 'Error accepting job' });
  }
});

export default router;
