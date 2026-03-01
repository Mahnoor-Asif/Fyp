const mongoose = require("mongoose");

const providerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  contactNumber: { type: String, required: true },
  cnicNumber: { type: String, required: true, unique: true },
  profilePhoto: String,
  cnicFront: String,
  cnicBack: String,
  criminalClearance: String,
  service: { type: String, default: "Not Set" },
  serviceType: { type: String, default: "Not Set" },
  status: {
    type: String,
    enum: ["pending", "approved", "blocked"],
    default: "pending",
  },
  rating: { type: Number, default: 0 },
  jobsCompleted: { type: Number, default: 0 },
  otp: { type: String, default: null },
  otpExpiry: { type: Date, default: null },
  isVerified: { type: Boolean, default: false },
  approvalOTP: { type: String, default: null },
  approvalOTPExpiry: { type: Date, default: null },
});

const Provider =
  mongoose.models.Provider || mongoose.model("Provider", providerSchema);

module.exports = Provider;
