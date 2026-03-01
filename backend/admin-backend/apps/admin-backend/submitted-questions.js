const express = require("express");
const router = express.Router();
const SubmittedQuestion = require("./models/SubmittedQuestion.js");

// ===== POST - Submit a new question =====
router.post("/", async (req, res) => {
  try {
    const { email, subject, question, serviceType } = req.body;

    if (!email || !subject || !question) {
      return res
        .status(400)
        .json({ message: "Email, subject, and question are required" });        
    }

    const newQuestion = new SubmittedQuestion({
      email,
      subject,
      question,
      serviceType: serviceType || 'Provider',
      status: "Pending",
    });

    await newQuestion.save();
    res
      .status(201)
      .json({ message: "Question submitted successfully", data: newQuestion });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== GET all submitted questions =====
router.get("/", async (req, res) => {
  try {
    const questions = await SubmittedQuestion.find().sort({ submittedAt: -1 });
    res.json(questions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== GET submitted questions by status =====
router.get("/status/:status", async (req, res) => {
  try {
    const { status } = req.params;
    const questions = await SubmittedQuestion.find({ status }).sort({
      submittedAt: -1,
    });
    res.json(questions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== GET answered questions by serviceType =====
router.get("/service/:serviceType/:status", async (req, res) => {
  try {
    const { serviceType, status } = req.params;
    const questions = await SubmittedQuestion.find({ serviceType, status }).sort({
      submittedAt: -1,
    });
    res.json(questions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== GET single submitted question by ID =====
router.get("/:id", async (req, res) => {
  try {
    const question = await SubmittedQuestion.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    res.json(question);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== PUT - Update submitted question status and answer =====
router.put("/:id", async (req, res) => {
  try {
    const { status, answer } = req.body;
    const question = await SubmittedQuestion.findById(req.params.id);

    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    if (status) question.status = status;
    if (answer) question.answer = answer;

    await question.save();
    res.json({
      message: "Question updated successfully",
      data: question,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== DELETE - Delete submitted question =====
router.delete("/:id", async (req, res) => {
  try {
    const question = await SubmittedQuestion.findByIdAndDelete(req.params.id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    res.json({ message: "Question deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;


