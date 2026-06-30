const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    stressLevel: {
      type: Number,
      required: true // Score (e.g., 0-21)
    },
    anxietyLevel: {
      type: Number,
      required: true // Score (e.g., 0-21)
    },
    depressionLevel: {
      type: Number,
      default: 0 // Score (e.g., 0-27)
    },
    answers: {
      type: Map,
      of: String
    },
    notes: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Assessment', assessmentSchema);
