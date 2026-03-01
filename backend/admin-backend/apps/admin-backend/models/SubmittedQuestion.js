const mongoose = require('mongoose');

const submittedQuestionSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
    },
    subject: {
      type: String,
      required: true,
    },
    question: {
      type: String,
      required: true,
    },
    serviceType: {
      type: String,
      enum: ['Provider', 'Seeker', 'Shop'],
      default: 'Provider',
    },
    status: {
      type: String,
      enum: ['Pending', 'Answered', 'Resolved'],
      default: 'Pending',
    },
    answer: {
      type: String,
      default: '',
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SubmittedQuestion', submittedQuestionSchema);
