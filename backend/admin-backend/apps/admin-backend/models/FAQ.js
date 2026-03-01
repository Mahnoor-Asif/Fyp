const mongoose = require("mongoose");

const faqSchema = new mongoose.Schema({
  question: { type: String, required: true },
  answer: { type: String, default: "" },
  category: { type: String, required: true }, // Provider, Seeker, Payment, Shop, General
  helpful: { type: Number, default: 0 },
  views: { type: Number, default: 0 },
  type: { type: String, enum: ["Admin", "System"], default: "Admin" }, // Admin or System FAQs
  status: { type: String, enum: ["Pending", "Answered", "Published"], default: "Published" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const FAQ = mongoose.models.FAQ || mongoose.model("FAQ", faqSchema);

module.exports = FAQ;
