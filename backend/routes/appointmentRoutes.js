const express = require('express');
const router = express.Router();
const {
  bookAppointment,
  getAppointments,
  updateAppointmentStatus,
  updateSessionNotes
} = require('../controllers/appointmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect); // Ensure all appointment routes are protected by default

router.post('/', authorize('client'), bookAppointment);
router.get('/', getAppointments);
router.put('/:id/status', updateAppointmentStatus);
router.put('/:id/notes', authorize('therapist'), updateSessionNotes);

module.exports = router;
