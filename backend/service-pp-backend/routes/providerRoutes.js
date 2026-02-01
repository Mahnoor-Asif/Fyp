import express from 'express';
import multer from 'multer';
import path from 'path';
import bcrypt from 'bcryptjs';
import Provider from '../models/Provider.js';
import axios from 'axios';

const router = express.Router();

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename(req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG and PNG images are allowed'));
    }
  }
});

router.post(
  '/signup',
  upload.fields([
    { name: 'profilePhoto', maxCount: 1 },
    { name: 'cnicFront', maxCount: 1 },
    { name: 'cnicBack', maxCount: 1 },
    { name: 'criminalClearance', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      let { name, email, contactNumber, cnicNumber, password } = req.body;
      email = email?.toLowerCase().trim();

      if (!name || !email || !contactNumber || !cnicNumber) {
        return res.status(400).json({
          success: false,
          message: 'Name, email, contact number, and CNIC are required'
        });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid email format'
        });
      }

      if (!/^[\d\-\+\s]{10,}$/.test(contactNumber)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid contact number'
        });
      }

      if (!req.files || !req.files.profilePhoto || !req.files.cnicFront || !req.files.cnicBack) {
        return res.status(400).json({
          success: false,
          message: 'Profile photo, CNIC front, and CNIC back are required'
        });
      }

      const existingProvider = await Provider.findOne({ email });
      if (existingProvider) {
        return res.status(409).json({
          success: false,
          message: 'Email already registered'
        });
      }

      const existingCnic = await Provider.findOne({ cnicNumber });
      if (existingCnic) {
        return res.status(409).json({
          success: false,
          message: 'CNIC already registered'
        });
      }

      const hashedPassword = await bcrypt.hash(password || 'DefaultPass@123', 10);

      const provider = new Provider({
        name: name.trim(),
        email,
        contactNumber: contactNumber.trim(),
        cnicNumber: cnicNumber.trim(),
        password: hashedPassword,
        profilePhoto: req.files.profilePhoto[0].filename,
        cnicFront: req.files.cnicFront[0].filename,
        cnicBack: req.files.cnicBack[0].filename,
        criminalClearance: req.files.criminalClearance?.[0]?.filename || null,
        registrationDate: new Date(),
        status: 'pending'
      });

      await provider.save();

      // Sync to admin database
      try {
        await axios.post('http://localhost:5001/api/admin/add-provider', {
          providerId: provider._id.toString(),
          name: provider.name,
          email: provider.email,
          contactNumber: provider.contactNumber,
          cnicNumber: provider.cnicNumber,
          profilePhoto: provider.profilePhoto,
          cnicFront: provider.cnicFront,
          cnicBack: provider.cnicBack,
          criminalClearance: provider.criminalClearance,
          status: 'pending'
        });
        console.log('✓ Provider synced to admin database');
      } catch (syncErr) {
        console.warn('⚠ Admin sync warning:', syncErr.message);
      }

      res.status(201).json({
        success: true,
        message: 'Registration successful!',
        providerId: provider._id,
        email: provider.email
      });

    } catch (error) {
      console.error('Signup error:', error);

      if (error.name === 'ValidationError') {
        const messages = Object.values(error.errors).map(err => err.message);
        return res.status(400).json({
          success: false,
          message: messages.join(', ')
        });
      }

      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        return res.status(409).json({
          success: false,
          message: `${field} already exists`
        });
      }

      res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }
  }
);

export default router;