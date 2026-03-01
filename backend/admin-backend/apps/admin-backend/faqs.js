const express = require("express");
const router = express.Router();
const FAQ = require("./models/FAQ.js");

// ===== GET all FAQs =====
router.get("/", async (req, res) => {
  try {
    const faqs = await FAQ.find().sort({ createdAt: -1 });
    res.json(faqs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== GET FAQs by type (Admin or System) =====
router.get("/type/:type", async (req, res) => {
  try {
    const { type } = req.params;
    const faqs = await FAQ.find({ type }).sort({ createdAt: -1 });
    res.json(faqs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== GET FAQs by category (Provider, Seeker, Shop, etc) =====
router.get("/category/:category", async (req, res) => {
  try {
    const { category } = req.params;
    const faqs = await FAQ.find({ category }).sort({ createdAt: -1 });
    res.json(faqs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== GET single FAQ by ID =====
router.get("/:id", async (req, res) => {
  try {
    const faq = await FAQ.findById(req.params.id);
    if (!faq) {
      return res.status(404).json({ message: "FAQ not found" });
    }
    res.json(faq);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== POST - Create new FAQ =====
router.post("/", async (req, res) => {
  try {
    const { question, answer, category, type, status } = req.body;

    if (!question || !category) {
      return res
        .status(400)
        .json({ message: "Question and category are required" });
    }

    const newFAQ = new FAQ({
      question,
      answer: answer || "",
      category,
      type: type || "Admin",
      status: status || "Published",
    });

    await newFAQ.save();
    res.status(201).json({ message: "FAQ created successfully", data: newFAQ });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== PUT - Update FAQ =====
router.put("/:id", async (req, res) => {
  try {
    const { question, answer, category, helpful, views, status } = req.body;
    const faq = await FAQ.findById(req.params.id);

    if (!faq) {
      return res.status(404).json({ message: "FAQ not found" });
    }

    if (question) faq.question = question;
    if (answer) faq.answer = answer;
    if (category) faq.category = category;
    if (helpful !== undefined) faq.helpful = helpful;
    if (views !== undefined) faq.views = views;
    if (status) faq.status = status;
    faq.updatedAt = Date.now();

    await faq.save();
    res.json({ message: "FAQ updated successfully", data: faq });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== DELETE - Remove FAQ =====
router.delete("/:id", async (req, res) => {
  try {
    const faq = await FAQ.findByIdAndDelete(req.params.id);
    if (!faq) {
      return res.status(404).json({ message: "FAQ not found" });
    }
    res.json({ message: "FAQ deleted successfully", data: faq });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== PATCH - Increment views =====
router.patch("/:id/view", async (req, res) => {
  try {
    const faq = await FAQ.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );
    if (!faq) {
      return res.status(404).json({ message: "FAQ not found" });
    }
    res.json({ message: "View count updated", data: faq });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== PATCH - Increment helpful votes =====
router.patch("/:id/helpful", async (req, res) => {
  try {
    const faq = await FAQ.findByIdAndUpdate(
      req.params.id,
      { $inc: { helpful: 1 } },
      { new: true }
    );
    if (!faq) {
      return res.status(404).json({ message: "FAQ not found" });
    }
    res.json({ message: "Helpful count updated", data: faq });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
