const express = require('express');
const router = express.Router();
const { submitAssessment, getAssessmentHistory } = require('../controllers/assessmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect); // Secure all assessment routes

router.post('/', authorize('client'), submitAssessment);
router.get('/', getAssessmentHistory);

module.exports = router;
