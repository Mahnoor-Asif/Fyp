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
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const Provider =
  mongoose.models.Provider || mongoose.model("Provider", providerSchema);

module.exports = Provider;
