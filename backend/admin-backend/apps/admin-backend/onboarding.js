const express = require("express");
const router = express.Router();
const Provider = require("./models/Provider.js");
const nodemailer = require("nodemailer");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, '.env') });

console.log("✓ Onboarding.js loaded - OTP approval routes available");

// Email configuration
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER || "your-email@gmail.com",
    pass: process.env.EMAIL_PASSWORD || "your-app-password",
  },
});

// ===== SEND APPROVAL NOTIFICATION AND UPDATE STATUS ===== 
router.post("/send-approval-otp", async (req, res) => {
  try {
    const { providerId, email } = req.body;
    if (!providerId || !email) {
      return res.status(400).json({ message: "Provider ID and email required" });
    }
    const provider = await Provider.findById(providerId);
    if (!provider) {
      return res.status(404).json({ message: "Provider not found" });
    }
    
    // Update provider status to approved
    provider.status = "approved";
    await provider.save();

    // EMAIL: Approval notification
    let emailSent = false;
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER || "defaultemail@gmail.com",
        to: email,
        subject: "Nexora - Profile Approved!",
        html: `<div style="max-width:600px;margin:auto;padding:20px;font-family:Arial"><div style="background:white;padding:30px;border-radius:10px"><h2 style="color:#05f51d">Profile Approved!</h2><p>Congratulations! Your profile has been approved. Open the Nexora app and click "Proceed to Account Settings" to set up your password and start accepting jobs.</p></div></div>`,
      });
      emailSent = true;
    } catch (e) { 
      console.error("Email error:", e); 
    }
    
    if (!emailSent) {
      return res.status(500).json({ success: false, message: "Email failed" }); 
    }
    res.status(200).json({ success: true, message: "Notification sent and provider approved" });      
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== CHECK APPROVAL STATUS =====
router.get("/check-approval/:providerId", async (req, res) => {
  try {
    const { providerId } = req.params;
    const provider = await Provider.findById(providerId);
    
    if (!provider) {
      return res.status(404).json({ message: "Provider not found" });
    }
    
    res.status(200).json({
      success: true,
      status: provider.status,
      isApproved: provider.status === "approved",
      email: provider.email,
      name: provider.name
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== SET PASSWORD (Called after OTP verification in mobile app) =====
router.post("/set-password", async (req, res) => {
  try {
    const { email, password, isVerified } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const provider = await Provider.findOne({ email });
    if (!provider) {
      return res.status(404).json({ error: "Provider not found" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update provider
    provider.password = hashedPassword;
    provider.isVerified = isVerified === true;
    provider.otp = null;
    provider.otpExpiry = null;
    provider.status = "approved";

    await provider.save();

    res.status(200).json({
      success: true,
      message: "Password set successfully. Your account is now active!",
    });
  } catch (error) {
    console.error("Set password error:", error);
    res.status(500).json({ error: "Failed to set password: " + error.message });
  }
});

module.exports = router;
