// booking.js - Updated to support full job lifecycle
import mongoose from "mongoose";
import multer from "multer";

// ✅ Booking Schema - Updated to support full job lifecycle
const bookingSchema = new mongoose.Schema({
  // Job Basics
  seekerId: mongoose.Schema.Types.ObjectId,
  name: String,
  email: String,
  phone: String,
  address: String,
  customerName: String,
  customerEmail: String,
  customerPhone: String,
  customerCity: String,
  location: String,
  locationDetails: {
    latitude: Number,
    longitude: Number,
    city: String,
  },

  // Service Details
  category: String,
  subcategory: String,
  description: String,
  photos: [String],
  image: String, // Backward compatibility - Base64 string
  price: Number,

  // Booking Details
  bookingType: String,
  scheduleDate: String,
  scheduledDate: String,
  scheduleTime: String,
  scheduledTime: String,
  amount: {
    type: Number,
    default: 0,
  },

  // Status Tracking
  status: {
    type: String,
    enum: ["open", "matched", "accepted", "in-progress", "completed", "cancelled"],
    default: "open",
  },
  currentStatus: String, // "arriving", "arrived", "in-progress", "completed"

  // Provider Matching
  matchedProviders: [
    {
      providerId: String,
      name: String,
      phone: String,
      rating: Number,
      proposedPrice: Number,
      responseStatus: String, // "pending", "accepted", "rejected"
      respondedAt: Date,
    },
  ],

  acceptedProvider: {
      providerId: String,
    phone: String,
    rating: Number,
    acceptedPrice: Number,
    acceptedAt: Date,
  },

  // Real-time Tracking
  providerLocation: {
    latitude: Number,
    longitude: Number,
    updatedAt: Date,
  },

  // Rating & Review
  rating: {
    score: Number,
    comment: String,
    reviewedBy: String, // "seeker" or "provider"
    createdAt: Date,
  },

  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const Booking = mongoose.model("Booking", bookingSchema);

// ✅ Multer setup (store file in memory to convert to Base64)
const storage = multer.memoryStorage();
export const upload = multer({ storage });

// ✅ POST booking handler - Create new job
export async function handleBooking(req, res) {
  try {
    const {
      seekerId,
      name,
      email,
      phone,
      address,
      category,
      subcategory,
      description,
      bookingType,
      amount,
      price,
      scheduleDate,
      scheduledDate,
      scheduleTime,
      scheduledTime,
      location,
      customerName,
      customerEmail,
      customerPhone,
      customerCity,
      categories,
      subcategories,
    } = req.body;

    // Convert image to Base64 if uploaded
    let imageBase64 = null;
    if (req.file) {
      imageBase64 = req.file.buffer.toString("base64");
    }

    const newBooking = new Booking({
      seekerId,
      name: name || customerName,
      email: email || customerEmail,
      phone: phone || customerPhone,
      address: address || location,
      customerName: customerName || name,
      customerEmail: customerEmail || email,
      customerPhone: customerPhone || phone,
      customerCity: customerCity,
      location: location || address,
      category,
      subcategory,
      description,
      bookingType,
      amount: amount || price,
      price: price || amount,
      scheduleDate: scheduleDate || scheduledDate,
      scheduledDate: scheduledDate || scheduleDate,
      scheduleTime: scheduleTime || scheduledTime,
      scheduledTime: scheduledTime || scheduleTime,
      image: imageBase64,
      categories: categories ? JSON.parse(categories) : [],
      subcategories: subcategories ? JSON.parse(subcategories) : [],
      status: "open",
    });

    await newBooking.save();

    res.status(201).json({
      success: true,
      message: "Job created successfully",
      data: newBooking,
    });
  } catch (error) {
    console.error("Error saving booking:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// ✅ GET all bookings handler
export async function getAllBookings(req, res) {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: bookings });
  } catch (error) {
    console.error("Error fetching bookings:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// ✅ GET booking by ID
export async function getBookingById(req, res) {
  try {
    const { id } = req.params;
    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    res.status(200).json({ success: true, data: booking });
  } catch (error) {
    console.error("Error fetching booking:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// ✅ Provider responds to job
export async function providerRespond(req, res) {
  try {
    const { id } = req.params;
    const { providerId, providerName, providerPhone, providerRating, proposedPrice, action } = req.body;

    if (!id || !providerId || !action) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    // Check if provider already responded
    const existingResponse = booking.matchedProviders.find(
      (p) => p.providerId === providerId
    );

    if (existingResponse) {
      // Update existing response
      existingResponse.responseStatus = action;
      existingResponse.respondedAt = new Date();
      if (action === "accepted") {
        existingResponse.proposedPrice = proposedPrice;
      }
    } else {
      // Add new provider response with complete data
      booking.matchedProviders.push({
        providerId,
        name: providerName,
        phone: providerPhone,
        phoneNumber: providerPhone,
        email: providerPhone, // Placeholder - use phone as fallback
        rating: providerRating || 4.5,
        averageRating: providerRating || 4.5,
        reviews: 0,
        totalReviews: 0,
        location: 'Service Location',
        address: 'Service Location',
        proposedPrice,
        visitingCharge: proposedPrice || 500,
        charge: proposedPrice || 500,
        responseStatus: action,
        respondedAt: new Date(),
        experience: '2+ years',
        yearsOfExperience: '2+ years',
        availability: 'Available Now',
        distance: '2 km',
        profilePhoto: 'https://via.placeholder.com/60',
        avatar: 'https://via.placeholder.com/60',
      });
    }

    // Update status if first response
    if (booking.status === "open" && booking.matchedProviders.length > 0) {
      booking.status = "matched";
    }

    booking.updatedAt = new Date();
    await booking.save();

    res.status(200).json({
      success: true,
      message: "Provider response recorded",
      data: booking,
    });
  } catch (error) {
    console.error("Error recording provider response:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// ✅ Seeker accepts provider
export async function acceptProvider(req, res) {
  try {
    const { id } = req.params;
    const { providerId, acceptedPrice } = req.body;

    if (!id || !providerId) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    // Find the provider in matched providers
    const provider = booking.matchedProviders.find(
      (p) => p.providerId === providerId
    );

    if (!provider) {
      return res.status(404).json({ success: false, message: "Provider not found" });
    }

    // Accept the provider
    booking.acceptedProvider = {
      providerId,
      name: provider.name,
      phone: provider.phone,
      rating: provider.rating,
      acceptedPrice: acceptedPrice || provider.proposedPrice,
      acceptedAt: new Date(),
    };

    booking.status = "accepted";
    booking.amount = acceptedPrice || provider.proposedPrice;
    booking.updatedAt = new Date();

    await booking.save();

    res.status(200).json({
      success: true,
      message: "Provider accepted",
      data: booking,
    });
  } catch (error) {
    console.error("Error accepting provider:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// ✅ Update job status (provider updates progress)
export async function updateJobStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, location } = req.body;

    if (!id || !status) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    booking.currentStatus = status;
    if (location) {
      booking.providerLocation = {
        latitude: location.latitude,
        longitude: location.longitude,
        updatedAt: new Date(),
      };
    }

    if (status === "completed") {
      booking.status = "completed";
    } else if (status && !["arriving", "arrived", "in-progress"].includes(status)) {
      booking.status = "in-progress";
    }

    booking.updatedAt = new Date();
    await booking.save();

    res.status(200).json({
      success: true,
      message: "Job status updated",
      data: booking,
    });
  } catch (error) {
    console.error("Error updating job status:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// ✅ Rate booking
export async function rateBooking(req, res) {
  try {
    const { id } = req.params;
    const { score, comment, reviewedBy } = req.body;

    if (!id || !score || !reviewedBy) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    booking.rating = {
      score,
      comment,
      reviewedBy,
      createdAt: new Date(),
    };

    booking.updatedAt = new Date();
    await booking.save();

    res.status(200).json({
      success: true,
      message: "Rating saved",
      data: booking,
    });
  } catch (error) {
    console.error("Error saving rating:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
}
