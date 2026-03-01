import express from 'express';
import multer from 'multer';
import path from 'path';
import nodemailer from 'nodemailer';
import Provider from './models/Provider.js';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Email transporter configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER || 'your-email@gmail.com',
    pass: process.env.GMAIL_PASS || 'your-app-password',
  },
});

// Generate 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Send OTP email function
async function sendOTPEmail(email, otp) {
  try {
    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: email,
      subject: 'Nexora - Email Verification OTP',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; max-width: 500px; margin: 0 auto;">
            <h2 style="color: #19034d; margin-bottom: 20px;">Welcome to Nexora!</h2>
            <p style="color: #666; margin-bottom: 20px;">Thank you for registering. Please verify your email to activate your account.</p>
            <p style="color: #666; margin-bottom: 20px;">Your OTP verification code is:</p>
            <div style="background-color: #f0f0f0; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 20px;">
              <span style="font-size: 32px; font-weight: bold; color: #0066CC; letter-spacing: 5px;">${otp}</span>
            </div>
            <p style="color: #999; font-size: 14px;">This code expires in 10 minutes.</p>
            <p style="color: #999; font-size: 14px;">If you didn't register with this email, please ignore this message.</p>
          </div>
        </div>
      `,
    });
    console.log(`✓ OTP email sent to ${email}`);
    return true;
  } catch (error) {
    console.error(`✗ Failed to send OTP email to ${email}:`, error.message);
    return false;
  }
}

// Signup route
router.post('/signup', upload.fields([
  { name: 'profilePhoto', maxCount: 1 },
  { name: 'cnicFront', maxCount: 1 },
  { name: 'cnicBack', maxCount: 1 },
  { name: 'criminalClearance', maxCount: 1 }
]), async (req, res) => {
  try {
    const { name, email, contactNumber, cnicNumber, password } = req.body;

    // Validate required fields
    if (!name || !email || !contactNumber || !cnicNumber || !password) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    // Check if account already exists
    const existing = await Provider.findOne({ email });
    if(existing) {
      return res.status(400).json({ success: false, message: 'Account already exists' });
    }

    // Generate OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Save new provider with OTP
    const newProvider = new Provider({
      name,
      email,
      contactNumber,
      cnicNumber,
      password,
      profilePhoto: req.files.profilePhoto ? req.files.profilePhoto[0].path : '',
      cnicFront: req.files.cnicFront ? req.files.cnicFront[0].path : '',
      cnicBack: req.files.cnicBack ? req.files.cnicBack[0].path : '',
      criminalClearance: req.files.criminalClearance ? req.files.criminalClearance[0].path : '',
      otp,
      otpExpiry,
      otpVerified: false
    });

    await newProvider.save();

    // Send OTP email to the provider's email
    const emailSent = await sendOTPEmail(email, otp);

    res.json({
      success: true,
      message: emailSent 
        ? 'Provider registered successfully. OTP sent to your email.' 
        : 'Provider registered successfully. OTP saved but email sending failed. Check console logs for OTP.',
      providerId: newProvider._id,
      email: newProvider.email,
      otp: process.env.NODE_ENV === 'development' ? otp : undefined // Only show OTP in dev mode
