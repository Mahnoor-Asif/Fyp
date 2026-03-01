// providers.js - Bridge to fetch service providers from provider backend
import express from "express";
import axios from "axios";

const router = express.Router();

const PROVIDER_API_URL = process.env.PROVIDER_API_URL || "http://localhost:5004";

// ✅ GET list of providers by category
router.get("/", async (req, res) => {
  try {
    const { category, limit = 10, skip = 0 } = req.query;

    // Call the provider backend API
    const url = `${PROVIDER_API_URL}/api/providers`;
    const params = {
      category,
      limit: parseInt(limit) || 10,
      skip: parseInt(skip) || 0
    };

    console.log(`✓ Fetching providers from: ${url}`, params);

    const response = await axios.get(url, { params });

    res.status(200).json({
      success: true,
      data: response.data.data,
      count: response.data.count,
      category: response.data.category
    });
  } catch (error) {
    console.error("❌ Error fetching providers:", error.message);
    
    // Return empty array instead of error to maintain compatibility
    res.status(200).json({
      success: true,
      data: [],
      count: 0,
      category: req.query.category || "all",
      error: error.message
    });
  }
});

// ✅ GET current provider profile by ID
router.get("/me", async (req, res) => {
  try {
    const providerId = req.headers["x-provider-id"] || req.query.providerId;

    if (!providerId) {
      return res.status(400).json({
        success: false,
        message: "Provider ID required"
      });
    }

    const url = `${PROVIDER_API_URL}/api/providers/me`;
    const response = await axios.get(url, {
      headers: { "x-provider-id": providerId }
    });

    res.status(200).json(response.data);
  } catch (error) {
    console.error("❌ Error fetching provider profile:", error.message);
    res.status(500).json({
      success: false,
      message: "Error fetching provider profile"
    });
  }
});

export default router;
