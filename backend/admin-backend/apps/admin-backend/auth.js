const express = require("express");
const router = express.Router();
const Provider = require("./models/Provider.js");
const nodemailer = require("nodemailer");
const dotenv = require("dotenv");

dotenv.config();

console.log("✓ Auth.js loaded - OTP routes available");

// Log all incoming requests to auth router
router.use((req, res, next) => {
  console.log(`[AUTH] ${req.method} ${req.path}`);
  next();
});

// Email configuration
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER || "your-email@gmail.com",
    pass: process.env.EMAIL_PASSWORD || "your-app-password",
  },
});

// Generate 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ===== SEND OTP =====
router.post("/send-otp", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Find provider
    let user = await Provider.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "Provider not found" });
    }

    // Generate OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    // Save OTP to database
    user.otp = otp;
    user.otpExpiry = otpExpiry;
    user.isVerified = false;
    await user.save();

    // Try to send OTP via email
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER || "your-email@gmail.com",
        to: email,
        subject: "Nexora - OTP Verification",
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
            <div style="background-color: white; padding: 30px; border-radius: 10px; max-width: 500px; margin: 0 auto;">
              <h2 style="color: #19034d; margin-bottom: 20px;">Verify Your Email</h2>
              <p style="color: #666; margin-bottom: 20px;">Your OTP verification code is:</p>
              <div style="background-color: #f0f0f0; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 20px;">
                <span style="font-size: 32px; font-weight: bold; color: #0066CC; letter-spacing: 5px;">${otp}</span>
              </div>
              <p style="color: #999; font-size: 14px;">This code expires in 10 minutes.</p>
              <p style="color: #999; font-size: 14px;">If you didn't request this, please ignore this email.</p>
            </div>
          </div>
        `,
      });
      console.log(`✓ OTP email sent to ${email}`);
    } catch (emailError) {
      console.log(`⚠ Email send failed (credentials not configured): ${emailError.message}`);
      console.log(`📌 For testing, OTP is: ${otp}`);
    }

    res.status(200).json({
      success: true,
      message: "OTP saved successfully. Check email or console logs for code.",
      otp: process.env.NODE_ENV === "development" ? otp : undefined,
    });
  } catch (error) {
    console.error("Send OTP error:", error);
    res.status(500).json({ error: "Failed to send OTP: " + error.message });
  }
});

// ===== VERIFY OTP =====
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const user = await Provider.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if OTP has expired
    if (new Date() > user.otpExpiry) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    // Check if OTP matches
    if (user.otp === otp) {
      user.isVerified = true;
      user.otp = null;
      user.otpExpiry = null;
      await user.save();

      res.status(200).json({
        success: true,
        message: "OTP verified successfully",
        userId: user._id,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP. Please check your email.",
      });
    }
  } catch (error) {
    console.error("Verify OTP error:", error);
    res.status(500).json({ error: "Server Error: " + error.message });
  }
});

// ===== RESEND OTP =====
router.post("/resend-otp", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await Provider.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    // Save new OTP
    user.otp = otp;
    user.otpExpiry = otpExpiry;
    await user.save();

    // Try to send new OTP via email
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER || "your-email@gmail.com",
        to: email,
        subject: "Nexora - New OTP Verification",
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
            <div style="background-color: white; padding: 30px; border-radius: 10px; max-width: 500px; margin: 0 auto;">
              <h2 style="color: #19034d; margin-bottom: 20px;">New OTP Code</h2>
              <p style="color: #666; margin-bottom: 20px;">Your new OTP verification code is:</p>
              <div style="background-color: #f0f0f0; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 20px;">
                <span style="font-size: 32px; font-weight: bold; color: #0066CC; letter-spacing: 5px;">${otp}</span>
              </div>
              <p style="color: #999; font-size: 14px;">This code expires in 10 minutes.</p>
            </div>
          </div>
        `,
      });
      console.log(`✓ New OTP email sent to ${email}`);
    } catch (emailError) {
      console.log(`⚠ Email send failed (credentials not configured): ${emailError.message}`);
      console.log(`📌 For testing, new OTP is: ${otp}`);
    }

    res.status(200).json({
      success: true,
      message: "New OTP sent successfully",
      otp: process.env.NODE_ENV === "development" ? otp : undefined,
    });
  } catch (error) {
    console.error("Resend OTP error:", error);
    res.status(500).json({ error: "Failed to resend OTP: " + error.message });
  }
});

module.exports = router;
