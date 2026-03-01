/**
 * Admin providers API: list registrations + add/update from app sync.
 */
const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const path = require("path");
const nodemailer = require("nodemailer");
const Provider = require(path.join(__dirname, "..", "models", "Provider.js"));

const router = express.Router();

const STATUS = { PENDING: "pending", APPROVED: "approved", BLOCKED: "blocked" };

// Email transporter for OTP
// Using Gmail SMTP with credentials from .env
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Verify transporter connection
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Email transporter error:', error.message);
    console.error('Make sure EMAIL_USER and EMAIL_PASSWORD are set in .env');
  } else {
    console.log('Email transporter ready (Gmail SMTP)');
  }
});

// Generate random OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function normalizePayload(body) {
  const name = body.name != null ? String(body.name).trim() : "";
  const email = body.email != null ? String(body.email).toLowerCase().trim() : "";
  const contactNumber =
    body.contactNumber != null && String(body.contactNumber).trim()
      ? String(body.contactNumber).trim()
      : "N/A";
  const cnicNumber =
    body.cnicNumber != null && String(body.cnicNumber).trim()
      ? String(body.cnicNumber).trim()
      : `synced-${email}`;
  const status =
    body.status === STATUS.APPROVED || body.status === STATUS.BLOCKED
      ? body.status
      : STATUS.PENDING;
  return {
    name,
    email,
    contactNumber,
    cnicNumber,
    profilePhoto: body.profilePhoto || "",
    cnicFront: body.cnicFront || "",
    cnicBack: body.cnicBack || "",
    criminalClearance: body.criminalClearance || "",
    status,
  };
}

/** GET /api/providers/registrations – list all providers for admin frontend */
router.get("/registrations", async (req, res) => {
  try {
    const list = await Provider.find().lean();
    res.set("Content-Type", "application/json");
    res.json(Array.isArray(list) ? list : []);
  } catch (err) {
    console.error("GET /api/providers/registrations:", err.message);
    res.status(500).json({
      message: "Error fetching providers",
      error: err.message,
    });
  }
});

/** POST /api/admin/add-provider – sync one provider from service-provider app */
router.post("/add-provider", async (req, res) => {
  try {
    const payload = normalizePayload(req.body);
    console.log('📥 add-provider received:', {
      name: payload.name,
      email: payload.email,
      cnicFrontLength: payload.cnicFront ? payload.cnicFront.length : 0,
      cnicBackLength: payload.cnicBack ? payload.cnicBack.length : 0,
      criminalClearanceLength: payload.criminalClearance ? payload.criminalClearance.length : 0
    });
    if (!payload.name || !payload.email) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required",
      });
    }

    const placeholderPassword = await bcrypt.hash(
      "synced-from-app-" + Date.now(),
      10
    );
    const providerData = {
      ...payload,
      password: placeholderPassword,
      service: "Not Set",
      serviceType: "Not Set",
      rating: 0,
      jobsCompleted: 0,
      updatedAt: new Date(),
    };

    const existing = await Provider.findOne({ email: payload.email });
    if (existing) {
      Object.assign(existing, {
        name: providerData.name,
        contactNumber: providerData.contactNumber,
        cnicNumber: providerData.cnicNumber,
        profilePhoto: providerData.profilePhoto,
        cnicFront: providerData.cnicFront,
        cnicBack: providerData.cnicBack,
        criminalClearance: providerData.criminalClearance,
        status: providerData.status,
        updatedAt: providerData.updatedAt,
      });
      await existing.save();
      return res.status(200).json({
        success: true,
        message: "Provider updated in admin",
        providerId: existing._id,
      });
    }

    const newProvider = new Provider({
      ...providerData,
      createdAt: new Date(),
    });
    await newProvider.save();
    console.log("✅ Provider synced to admin:", payload.email);
    res.status(201).json({
      success: true,
      message: "Provider added to admin",
      providerId: newProvider._id,
    });
  } catch (err) {
    console.error("POST /api/admin/add-provider:", err.message);
    res.status(500).json({
      success: false,
      message: "Error syncing provider to admin",
      error: err.message,
    });
  }
});

/** POST /api/send-approval-otp - Send OTP to provider for approval */
router.post("/send-approval-otp", async (req, res) => {
  try {
    console.log('📡 /send-approval-otp endpoint hit');
    console.log('   Request body:', req.body);
    
    const { providerId, email } = req.body;

    console.log('   Extracted fields:', { providerId, email });

    if(!providerId || !email) {
      console.error('❌ Validation failed: Missing providerId or email');
      return res.status(400).json({
        success: false,
        message: "Provider ID and email are required"
      });
    }

    // Generate and save OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const provider = await Provider.findByIdAndUpdate(
      providerId,
      { 
        approvalOTP: otp,
        approvalOTPExpiry: otpExpiry
      },
      { new: true }
    );

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Provider not found"
      });
    }

    // Send OTP via email
    const mailOptions = {
      from: process.env.EMAIL_USER || process.env.GMAIL_USER || "noreply@nexora.com",
      to: email,
      subject: "Account Approval Verification - Nexora",
      html: `
        <h2>Account Approval Verification</h2>
        <p>Your account has been approved by Nexora Admin!</p>
        <p>Please use the following OTP to verify your account:</p>
        <h3 style="color: #05f51d; font-size: 24px; letter-spacing: 2px;">${otp}</h3>
        <p>This OTP is valid for 10 minutes.</p>
        <p>If you didn't request this, please contact support.</p>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Approval OTP sent to ${email}`);

    res.json({
      success: true,
      message: "OTP sent successfully",
      expiresIn: 600 // 10 minutes in seconds
    });
  } catch (err) {
    console.error("POST /api/send-approval-otp:", err.message);
    console.error("Full error details:", err);
    res.status(500).json({
      success: false,
      message: "Error sending OTP",
      error: err.message
    });
  }
});

/** POST /api/verify-approval-otp - Verify OTP for provider approval */
  router.post("/verify-approval-otp", async (req, res) => {
    try {
      const { providerId, otp } = req.body;

      if (!providerId || !otp) {
        return res.status(400).json({
          success: false,
          message: "Provider ID and OTP are required"
        });
      }

      const provider = await Provider.findById(providerId);

      if (!provider) {
        return res.status(404).json({
          success: false,
          message: "Provider not found"
        });
      }

      // Check if OTP matches
      if (provider.approvalOTP !== otp) {
        return res.status(400).json({
          success: false,
          message: "Invalid OTP"
        });
      }

      // Check if OTP has expired
      if (!provider.approvalOTPExpiry || new Date() > new Date(provider.approvalOTPExpiry)) {
        return res.status(400).json({
          success: false,
          message: "OTP has expired"
        });
      }

      // OTP is valid, now approve the provider
      const updatedProvider = await Provider.findByIdAndUpdate(
        providerId,
        {
          status: "approved",
          approvalOTP: null,
          approvalOTPExpiry: null,
          updatedAt: new Date()
        },
        { new: true }
      );

      console.log(`✅ Provider ${updatedProvider.email} approved via OTP verification`);

      res.json({
        success: true,
        message: "Provider approved successfully",
        provider: updatedProvider
      });
    } catch (err) {
      console.error("POST /api/verify-approval-otp:", err.message);
      res.status(500).json({
        success: false,
        message: "Error verifying OTP",
        error: err.message
      });
    }
  });

  /** PUT /api/providers/:id - Update provider status (approve/reject) */
router.put("/:id", async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["pending", "approved", "blocked"];
    
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Must be pending, approved, or blocked"
      });
    }

    const provider = await Provider.findByIdAndUpdate(
      req.params.id,
      { status, updatedAt: new Date() },
      { new: true }
    );

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Provider not found"
      });
    }

    console.log(`✅ Provider ${provider.email} status updated to: ${status}`);
    res.json({
      success: true,
      message: `Provider ${status} successfully`,
      provider
    });
  } catch (err) {
    console.error("PUT /api/providers/:id:", err.message);
    res.status(500).json({
      success: false,
      message: "Error updating provider",
      error: err.message
    });
  }
});

/** GET /api/admin/document/:providerId/:docType - Get document as image/download */
router.get("/document/:providerId/:docType", async (req, res) => {
  try {
    const { providerId, docType } = req.params;
    const provider = await Provider.findById(providerId);
    
    if (!provider) {
      return res.status(404).json({ message: "Provider not found" });
    }

    let docData = '';
    let defaultMime = 'image/jpeg';

    // Get the document field
    switch (docType) {
      case 'cnic-front':
        docData = provider.cnicFront;
        break;
      case 'cnic-back':
        docData = provider.cnicBack;
        break;
      case 'criminal-clearance':
        docData = provider.criminalClearance;
        defaultMime = 'application/pdf';
        break;
      default:
        return res.status(400).json({ message: "Invalid document type" });
    }

    if (!docData) {
      return res.status(404).json({ message: "Document not found" });
    }

    // Helper function to convert stored data to proper format
    const processDocument = (data, mime) => {
      // If it's already a data URL, return as-is
      if (data.startsWith('data:')) {
        return data;
      }

      // If it's a file path (from uploads), convert to URL
      if (data.includes('uploads') || !data.startsWith('http')) {
        const cleanPath = data.replace(/\\/g, '/');
        return `http://localhost:5000/${cleanPath}`;
      }

      // If it's already a URL, return as-is
      if (data.startsWith('http')) {
        return data;
      }

      // Otherwise assume it's raw base64, add data URL prefix
      return `data:${mime};base64,${data}`;
    };

    const docUrl = processDocument(docData, defaultMime);
    res.json({ 
      success: true, 
      url: docUrl,
      type: docType,
      mimeType: defaultMime
    });

  } catch (err) {
    console.error('Error fetching document:', err.message);
    res.status(500).json({ 
      message: "Error fetching document",
      error: err.message 
    });
  }
});

/** GET /api/admin/debug/:providerId - Debug endpoint to see raw provider data */
router.get("/debug/:providerId", async (req, res) => {
  try {
    const { providerId } = req.params;
    const provider = await Provider.findById(providerId);
    
    if (!provider) {
      return res.status(404).json({ message: "Provider not found" });
    }

    res.json({
      name: provider.name,
      email: provider.email,
      cnicFront: provider.cnicFront ? {
        length: provider.cnicFront.length,
        starts: provider.cnicFront.substring(0, 50),
        preview: provider.cnicFront.substring(0, 100) + '...'
      } : 'NULL/EMPTY',
      cnicBack: provider.cnicBack ? {
        length: provider.cnicBack.length,
        starts: provider.cnicBack.substring(0, 50),
        preview: provider.cnicBack.substring(0, 100) + '...'
      } : 'NULL/EMPTY',
      criminalClearance: provider.criminalClearance ? {
        length: provider.criminalClearance.length,
        starts: provider.criminalClearance.substring(0, 50),
        preview: provider.criminalClearance.substring(0, 100) + '...'
      } : 'NULL/EMPTY',
      createdAt: provider.createdAt,
      status: provider.status
    });

  } catch (err) {
    console.error('Error fetching debug info:', err.message);
    res.status(500).json({ 
      message: "Error fetching debug info",
      error: err.message 
    });
  }
});

module.exports = router;
