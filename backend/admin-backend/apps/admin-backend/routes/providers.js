/**
 * Admin providers API: list registrations + add/update from app sync.
 */
const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const path = require("path");
const Provider = require(path.join(__dirname, "..", "models", "Provider.js"));

const router = express.Router();

const STATUS = { PENDING: "pending", APPROVED: "approved", BLOCKED: "blocked" };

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

module.exports = router;
