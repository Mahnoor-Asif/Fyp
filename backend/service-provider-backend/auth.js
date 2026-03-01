import express from "express";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

// Initialize Express Router
const router = express.Router();

// Define User Schema
const userSchema = new mongoose.Schema({
  name: { type: String },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

const User = mongoose.models.User || mongoose.model("User", userSchema);

// OTP Schema for storing temporary OTPs
const otpSchema = new mongoose.Schema({
  email: { type: String, required: true },
  otp: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 600 }, // Expires in 10 minutes
});

const OTP = mongoose.models.OTP || mongoose.model("OTP", otpSchema);
// Provider Schema for registration with documents
const providerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  contactNumber: { type: String },
  cnicNumber: { type: String },
  profilePhoto: { type: String },
  cnicFront: { type: String },
  cnicBack: { type: String },
  criminalClearance: { type: String },
  skills: { type: [String], default: [] },
    resetToken: { type: String, default: null },
    resetTokenExpiry: { type: Date, default: null },
});

const Provider = mongoose.models.Provider || mongoose.model("Provider", providerSchema);

// Email Configuration
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Test the email configuration on startup
transporter.verify((error, success) => {
  if (error) {
    console.error("❌ Email transporter error:", error.message);
    console.error("   Ensure EMAIL_USER and EMAIL_PASS are correct in .env");
    console.error("   For Gmail: Use an App Password if 2FA is enabled");
  } else if (success) {
    console.log("✅ Email transporter connected and ready");
  }
});

// Generate OTP Function
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// -------------------------
// Register Route - With OTP Verification
// -------------------------
// 📧 Registration Flow:
// 1. User enters email → POST /api/send-otp (OTP sent to email)
// 2. User enters OTP + password → POST /api/register (account created)
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, otp } = req.body;

    if (!email || !password || !otp)
      return res.status(400).json({ success: false, message: "Email, password, and OTP required" });
    
    if (password.length < 6)
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });

    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ success: false, message: "User already exists" });
    
    // Verify OTP before creating user
    console.log(`🔐 Verifying OTP for registration: ${email}`);
    const otpRecord = await OTP.findOne({ email, otp });
    if (!otpRecord)
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ name, email, password: hashedPassword });
    await newUser.save();

    // Delete OTP after successful registration
    await OTP.deleteOne({ _id: otpRecord._id });

    console.log(`✅ User registered successfully: ${email}`);
    res.json({ 
      success: true, 
      message: "Registration successful",
      user: { id: newUser._id, name: newUser.name, email: newUser.email }
    });
  } catch (error) {
    console.error("Registration Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// -------------------------
// Login Route
// -------------------------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: "Email and password required" });
    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ success: false, message: "User not found" });
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword)
      return res.status(401).json({ success: false, message: "Invalid password" });
    res.json({
      success: true,
      message: "Login successful",
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// -------------------------
// Send OTP Route
// -------------------------
router.post("/send-otp", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    console.log("📧 Sending OTP to:", email);

    // Generate OTP
    const otp = generateOTP();
    console.log("🔑 Generated OTP:", otp);

    // Save OTP to database
    try {
      await OTP.deleteOne({ email });
      const otpRecord = new OTP({ email, otp });
      await otpRecord.save();
      console.log("✅ OTP saved for:", email);
    } catch (dbErr) {
      console.error("❌ DB Error:", dbErr.message);
      return res.status(500).json({ success: false, message: "Failed to save OTP" });
    }

    // Send OTP via email
    try {
      const mailOptions = {
        from: process.env.EMAIL_USER || "hajjar@beingagilist.com",
        to: email,
        subject: "Your OTP for Account Setup",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #19034d;">Email Verification</h2>
            <p>Your OTP code for account setup is:</p>
            <h1 style="color: #05f51d; letter-spacing: 5px; font-size: 48px; margin: 20px 0;">${otp}</h1>
            <p style="color: #666;">This code will expire in 10 minutes.</p>
            <p style="color: #999; font-size: 12px;">If you didn't request this OTP, please ignore this email.</p>
          </div>
        `,
        text: `Your OTP code is ${otp}. It will expire in 10 minutes.`,
      };

      console.log("📧 Attempting to send email...");
      const info = await transporter.sendMail(mailOptions);
      console.log(`✅ OTP email sent successfully to: ${email}`);
      console.log(`   Response: ${info.response}`);
    } catch (emailErr) {
      console.error(`❌ Email send failed: ${emailErr.message}`);
      return res.status(500).json({ success: false, message: "Failed to send OTP email: " + emailErr.message });
    }

    // Respond after successful email send
    return res.json({
      success: true,
      message: "OTP sent to email",
      email: email
    });

  } catch (error) {
    console.error("❌ Send-OTP Error:", error.message);
    return res.status(500).json({ success: false, message: "Error: " + error.message });
  }
});

// -------------------------
// Verify OTP Route
// -------------------------
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and OTP required" });
    }

    console.log("🔐 Verifying OTP for:", email);

    const otpRecord = await OTP.findOne({ email, otp });

    if (!otpRecord) {
      console.log("❌ Invalid OTP");
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    // Delete after verification
    await OTP.deleteOne({ _id: otpRecord._id });

    console.log("✅ OTP verified");

    return res.json({
      success: true,
      message: "OTP verified",
      email: email
    });
  } catch (error) {
    console.error("Verify-OTP Error:", error.message);
    return res.status(500).json({ success: false, message: "Error" });
  }
});

// -------------------------
// Change Password Route
// -------------------------
router.post("/change-password", async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({ success: false, message: "Email and password required" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: "Min 6 characters" });
    }

    console.log("🔐 Changing password for:", email);

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const result = await User.findOneAndUpdate(
      { email },
      { password: hashedPassword },
      { new: true }
    );

    if (!result) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    console.log("✅ Password changed");

    return res.json({
      success: true,
      message: "Password changed",
      email: email
    });
  } catch (error) {
    console.error("Change-Password Error:", error.message);
    return res.status(500).json({ success: false, message: "Error" });
  }
});

// -------------------------
  // Provider Signup - With Base64 Encoded Images
  // -------------------------
  router.post("/signup", async (req, res) => {
    try {
      const { name, email, password, contactNumber, cnicNumber, profilePhoto, cnicFront, cnicBack, criminalClearance } = req.body;      

      console.log('📝 /signup request received');
      console.log('  - name:', name, '(empty?', !name, ')');
      console.log('  - email:', email, '(empty?', !email, ')');
      console.log('  - password:', password, '(empty?', !password, ')');
      console.log('  - contactNumber:', contactNumber);
      console.log('  - cnicNumber:', cnicNumber);
      console.log('  - profilePhoto starts with data:image?', profilePhoto?.startsWith?.('data:image'));
      console.log('  - cnicFront starts with data:image?', cnicFront?.startsWith?.('data:image'));
      console.log('  - cnicBack starts with data:image?', cnicBack?.startsWith?.('data:image'));
      console.log('  - criminalClearance starts with data:image?', criminalClearance?.startsWith?.('data:image'));

      // Validate required fields
      if (!name || !email || !password) {
        console.log('❌ Validation failed: Missing required field');
        return res.status(400).json({ success: false, message: "Name, email, and password required" });
      }

      // Check if provider already exists
      const existingProvider = await Provider.findOne({ email: email.toLowerCase() });
      if (existingProvider) {
        return res.status(400).json({ success: false, message: "Email already registered" });
      }

      // Validate and prepare base64 image strings  
      // Now accepts all data URLs (data:image/*, data:application/pdf/, etc)
      const imageData = {};
      if (profilePhoto && typeof profilePhoto === "string" && profilePhoto.startsWith("data:")) {
        imageData.profilePhoto = profilePhoto;
        console.log('✓ profilePhoto stored:', profilePhoto.substring(0, 50) + '...');
      } else if (profilePhoto) {
        console.log('⚠️  profilePhoto rejected - does not start with data:');
      }
      if (cnicFront && typeof cnicFront === "string" && cnicFront.startsWith("data:")) {
        imageData.cnicFront = cnicFront;
        console.log('✓ cnicFront stored');
      } else if (cnicFront) {
        console.log('⚠️  cnicFront rejected - does not start with data:');
      }
      if (cnicBack && typeof cnicBack === "string" && cnicBack.startsWith("data:")) {
        imageData.cnicBack = cnicBack;
        console.log('✓ cnicBack stored');
      } else if (cnicBack) {
        console.log('⚠️  cnicBack rejected - does not start with data:');
      }
      if (criminalClearance && typeof criminalClearance === "string" && criminalClearance.startsWith("data:")) {
        imageData.criminalClearance = criminalClearance;
        console.log('✓ criminalClearance stored');
      } else if (criminalClearance) {
        console.log('⚠️  criminalClearance rejected - does not start with data:');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create Provider with image data
      const newProvider = new Provider({
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        contactNumber,
        cnicNumber,
        ...imageData
      });
      await newProvider.save();

    console.log(`âœ… Provider registered successfully: ${email}`);
    
    // Automatically sync to admin backend
    try {
      const adminBackendUrl = process.env.ADMIN_BACKEND_URL || "http://localhost:5001";
      const syncResponse = await fetch(`${adminBackendUrl}/api/admin/add-provider`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProvider.name,
          email: newProvider.email,
          contactNumber: newProvider.contactNumber,
          cnicNumber: newProvider.cnicNumber,
          profilePhoto: newProvider.profilePhoto,
          cnicFront: newProvider.cnicFront,
          cnicBack: newProvider.cnicBack,
          criminalClearance: newProvider.criminalClearance,
          service: "Not Set",
          serviceType: "Not Set",
          status: "pending"
        })
      });
      
      if (syncResponse.ok) {
        console.log(`âœ… Provider synced to admin backend: ${email}`);
      }
    } catch (syncErr) {
      console.warn(`âš  Sync to admin failed (non-critical): ${syncErr.message}`);
    }
    
    res.status(201).json({
      success: true,
      message: "Provider registered successfully",
      providerId: newProvider._id,
      provider: {
        email: newProvider.email,
        name: newProvider.name,
        profilePhoto: newProvider.profilePhoto,
        cnicFront: newProvider.cnicFront,
        cnicBack: newProvider.cnicBack,
        criminalClearance: newProvider.criminalClearance
      }
    });
  } catch (error) {
    console.error("Provider Signup Error:", error.message);
    res.status(500).json({ success: false, message: "Registration failed", error: error.message });
  }
});

  // Update Skills - Called after signup to save selected skills
  router.post("/update-skills", async (req, res) => {
    try {
      const { email, skills } = req.body;

      if (!email || !skills || !Array.isArray(skills)) {
        return res.status(400).json({ success: false, message: "Email and skills array required" });
      }

      // Extract subcategories from skills objects
      const skillsList = [];
      skills.forEach((skill) => {
        if (skill.subcategories && Array.isArray(skill.subcategories)) {
          skillsList.push(...skill.subcategories);
        }
      });

      // Find provider by email and update skills
      const updatedProvider = await Provider.findOneAndUpdate(
        { email: email.toLowerCase() },
        { skills: skillsList },
        { new: true }
      );

      if (!updatedProvider) {
        return res.status(404).json({ success: false, message: "Provider not found" });
      }

      console.log(`✅ Skills updated for ${email}`);
      res.json({
        success: true,
        message: "Skills updated successfully",
        providerId: updatedProvider._id
      });
    } catch (error) {
      console.error("Update Skills Error:", error.message);
      res.status(500).json({ success: false, message: "Failed to update skills", error: error.message });
    }
  });

    // Update Certifications - Accept certification count
    router.post("/update-certifications", async (req, res) => {
      try {
        const { email, certCount } = req.body;

        if (!email) {
          return res.status(400).json({ success: false, message: "Email required" });
        }

        // Find provider by email
        const provider = await Provider.findOne({ email: email.toLowerCase() });

        if (!provider) {
          return res.status(404).json({ success: false, message: "Provider not found" });
        }

        console.log(`✅ Certifications recorded: ${certCount} files for ${email}`);
        res.json({
          success: true,
          message: "Certifications recorded",
          providerId: provider._id
        });
      } catch (error) {
        console.error("Update Certifications Error:", error.message);
        res.status(500).json({ success: false, message: "Failed to update certifications", error: error.message });
      }
    });

    // Finalize Registration - Mark provider as registered
    router.post("/finalize-registration", async (req, res) => {
      try {
        const { email } = req.body;

        if (!email) {
          return res.status(400).json({ success: false, message: "Email required" });
        }

        // Find provider by email - they're already created, just confirm
        const provider = await Provider.findOne({ email: email.toLowerCase() });

        if (!provider) {
          return res.status(404).json({ success: false, message: "Provider not found" });
        }

        console.log(`✅ Registration finalized for ${email}`);
        res.json({
          success: true,
          message: "Registration finalized",
          providerId: provider._id
        });
      } catch (error) {
        console.error("Finalize Registration Error:", error.message);
        res.status(500).json({ success: false, message: "Failed to finalize registration", error: error.message });
      }
    });

// ===== FORGOT PASSWORD =====
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    // Find provider by email
    const provider = await ServiceProvider.findOne({ email });
    if (!provider) {
      return res.status(404).json({ success: false, message: "Provider not found" });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
    
    // Save reset token with expiry (1 hour)
    provider.resetToken = resetTokenHash;
    provider.resetTokenExpiry = new Date(Date.now() + 3600000);
    await provider.save();

    // Create reset link pointing to frontend
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8081';
    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}&email=${email}`;

    // Send email with reset link
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Nexora - Password Reset Request",
      html: `
        <div style="max-width:600px;margin:auto;padding:20px;font-family:Arial">
          <div style="background:white;padding:30px;border-radius:10px">
            <h2 style="color:#19034d">Password Reset Request</h2>
            <p>Hello,</p>
            <p>We received a request to reset your password. We direct you to kindly change your password by clicking the link below.</p>
            <p style="margin:20px 0">
              <a href="${resetLink}" style="backgroundColor:#05f51d;color:#19034d;padding:12px 30px;text-decoration:none;border-radius:5px;display:inline-block;font-weight:bold">
                Set New Password
              </a>
            </p>
            <p>Or copy and paste this link in your browser:</p>
            <p style="word-break:break-all;color:#666">${resetLink}</p>
            <p>This link will expire in 1 hour.</p>
            <p>If you did not request a password reset, please ignore this email.</p>
            <hr style="border:none;border-top:1px solid #ddd;margin:20px 0">
            <p style="color:#999;font-size:12px">© 2026 Nexora Services. All rights reserved.</p>
          </div>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({ 
      success: true, 
      message: "Password reset link sent to your email. Please check your inbox." 
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ success: false, message: "Failed to process password reset request" });
  }
});

// ===== VALIDATE RESET TOKEN =====
router.post("/validate-reset-token", async (req, res) => {
  try {
    const { token, email } = req.body;

    if (!token || !email) {
      return res.status(400).json({ success: false, message: "Token and email are required" });
    }

    // Find provider by email
    const provider = await Provider.findOne({ email });
    if (!provider) {
      return res.status(404).json({ success: false, message: "Provider not found" });
    }

    // Hash the token to compare with stored hash
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Check if token matches and hasn't expired
    if (provider.resetToken !== tokenHash) {
      return res.status(400).json({ success: false, message: "Invalid reset token" });
    }

    if (new Date() > provider.resetTokenExpiry) {
      return res.status(400).json({ success: false, message: "Reset token has expired" });
    }

    res.status(200).json({ success: true, message: "Token is valid" });
  } catch (error) {
    console.error("Validate Reset Token Error:", error);
    res.status(500).json({ success: false, message: "Failed to validate token" });
  }
});

// ===== RESET PASSWORD =====
router.post("/reset-password", async (req, res) => {
  try {
    const { token, email, newPassword } = req.body;

    if (!token || !email || !newPassword) {
      return res.status(400).json({ success: false, message: "Token, email, and new password are required" });
    }

    // Validate new password length
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters long" });
    }

    // Find provider by email
    const provider = await ServiceProvider.findOne({ email });
    if (!provider) {
      return res.status(404).json({ success: false, message: "Provider not found" });
    }

    // Hash the token to compare with stored hash
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Check if token matches and hasn't expired
    if (provider.resetToken !== tokenHash) {
      return res.status(400).json({ success: false, message: "Invalid reset token" });
    }

    if (new Date() > provider.resetTokenExpiry) {
      return res.status(400).json({ success: false, message: "Reset token has expired" });
    }

    // Hash and save new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    provider.password = hashedPassword;
    provider.resetToken = null;
    provider.resetTokenExpiry = null;
    await provider.save();

    console.log(`✅ Password reset successful for ${email}`);
    res.status(200).json({ success: true, message: "Password has been reset successfully. You can now login with your new password." });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ success: false, message: "Failed to reset password" });
  }
});

// ===== GET AVAILABLE PROVIDERS =====
router.get('/providers', async (req, res) => {
  try {
    const { category, skills } = req.query;
    console.log('📋 Fetching providers with query:', { category, skills });

    let query = {};
    
    // Filter by category/specialization if provided
    if (category) {
      query = {
        $or: [
          { category: { $regex: category, $options: 'i' } },
          { specialization: { $regex: category, $options: 'i' } },
          { service: { $regex: category, $options: 'i' } },
          { skills: { $in: [category] } }
        ]
      };
    }

    // Filter by skills if provided
    if (skills) {
      const skillsArray = Array.isArray(skills) ? skills : [skills];
      query.skills = { $in: skillsArray };
    }

    const providers = await Provider.find(query).limit(10).lean();
    
    console.log(`✅ Found ${providers.length} providers`);
    
    res.json({
      success: true,
      data: providers,
      count: providers.length
    });
  } catch (error) {
    console.error('❌ Error fetching providers:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch providers',
      data: []
    });
  }
});

export default router;



