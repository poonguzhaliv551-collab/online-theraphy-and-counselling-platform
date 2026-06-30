const express = require('express');
const router = express.Router();
const {
  getTherapists,
  getTherapistById,
  getMyTherapistProfile,
  updateTherapistProfile,
  updateAvailability
} = require('../controllers/therapistController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/', getTherapists);
router.get('/profile/me', protect, authorize('therapist'), getMyTherapistProfile);
router.get('/:id', getTherapistById);
router.put('/profile', protect, authorize('therapist'), updateTherapistProfile);
router.put('/availability', protect, authorize('therapist'), updateAvailability);

module.exports = router;
