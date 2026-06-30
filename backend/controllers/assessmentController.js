const Assessment = require('../models/Assessment');

// @desc    Submit a new mental health assessment
// @route   POST /api/assessments
// @access  Private (Client only)
const submitAssessment = async (req, res) => {
  try {
    const { stressLevel, anxietyLevel, depressionLevel, answers, notes } = req.body;

    const assessment = await Assessment.create({
      userId: req.user.id,
      stressLevel: Number(stressLevel),
      anxietyLevel: Number(anxietyLevel),
      depressionLevel: Number(depressionLevel) || 0,
      answers,
      notes: notes || ''
    });

    res.status(201).json({
      success: true,
      message: 'Assessment results submitted and saved successfully',
      data: assessment
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get assessment history for a client
// @route   GET /api/assessments
// @access  Private
const getAssessmentHistory = async (req, res) => {
  try {
    let targetUserId = req.user.id;

    // Therapists and admins can look up a specific client's history
    if (req.user.role !== 'client' && req.query.userId) {
      targetUserId = req.query.userId;
    }

    const history = await Assessment.find({ userId: targetUserId }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  submitAssessment,
  getAssessmentHistory
};
