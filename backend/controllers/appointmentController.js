const Appointment = require('../models/Appointment');
const Therapist = require('../models/Therapist');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Helper to generate a random room ID for video sessions
const generateVideoRoomId = () => {
  return Math.random().toString(36).substring(2, 11);
};

// @desc    Book a new appointment
// @route   POST /api/appointments
// @access  Private (Client only)
const bookAppointment = async (req, res) => {
  try {
    const { therapistId, appointmentDate, timeSlot, amountPaid } = req.body;

    // Verify therapist exists
    const therapistUser = await User.findById(therapistId);
    if (!therapistUser || therapistUser.role !== 'therapist') {
      return res.status(404).json({ success: false, message: 'Therapist not found' });
    }

    const therapistProfile = await Therapist.findOne({ userId: therapistId });
    if (!therapistProfile) {
      return res.status(404).json({ success: false, message: 'Therapist profile not initialized' });
    }

    // Determine the weekday of the selected date
    const dateObj = new Date(appointmentDate);
    const options = { weekday: 'long' };
    const selectedDay = dateObj.toLocaleDateString('en-US', options); // 'Monday', 'Tuesday', etc.

    // Find the day's slot configuration
    const dayAvailability = therapistProfile.availability.find(
      (a) => a.dayOfWeek.toLowerCase() === selectedDay.toLowerCase()
    );

    if (!dayAvailability) {
      return res.status(400).json({
        success: false,
        message: `Therapist is not available on ${selectedDay}s`
      });
    }

    // Find the specific time slot
    const slot = dayAvailability.slots.find((s) => s.time === timeSlot);
    if (!slot) {
      return res.status(400).json({
        success: false,
        message: `Time slot ${timeSlot} is not offered by this therapist on ${selectedDay}s`
      });
    }

    if (slot.isBooked) {
      return res.status(400).json({
        success: false,
        message: 'This time slot has already been booked'
      });
    }

    // Book the slot
    slot.isBooked = true;
    await therapistProfile.save();

    // Create the appointment record
    const videoRoomId = generateVideoRoomId();
    const appointment = await Appointment.create({
      clientId: req.user.id,
      therapistId,
      appointmentDate: dateObj,
      timeSlot,
      videoLink: videoRoomId,
      amountPaid: amountPaid || therapistProfile.sessionFee,
      sessionStatus: 'pending'
    });

    const populatedAppointment = await Appointment.findById(appointment._id)
      .populate('clientId', 'name email avatar')
      .populate('therapistId', 'name email avatar');

    // Create Notification in database for the therapist
    const notification = await Notification.create({
      recipientId: therapistId,
      senderId: req.user.id,
      appointmentId: appointment._id,
      type: 'booking_request',
      message: `${req.user.name} requested an appointment on ${dateObj.toLocaleDateString(undefined, { dateStyle: 'medium' })} at ${timeSlot}`
    });

    const populatedNotification = await Notification.findById(notification._id)
      .populate('senderId', 'name avatar role')
      .populate('appointmentId');

    // Emit real-time notification
    const io = req.app.get('io');
    if (io) {
      io.to(`user-${therapistId}`).emit('new-notification', populatedNotification);
    }

    res.status(201).json({
      success: true,
      message: 'Appointment booking requested successfully! Pending therapist approval.',
      data: populatedAppointment
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all appointments for active user (role-based filter)
// @route   GET /api/appointments
// @access  Private
const getAppointments = async (req, res) => {
  try {
    let query = {};

    if (req.user.role === 'client') {
      query.clientId = req.user.id;
    } else if (req.user.role === 'therapist') {
      query.therapistId = req.user.id;
    }

    const appointments = await Appointment.find(query)
      .populate('clientId', 'name email avatar phone')
      .populate('therapistId', 'name email avatar phone')
      .sort({ appointmentDate: 1, timeSlot: 1 });

    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update appointment status (cancellations/completions)
// @route   PUT /api/appointments/:id/status
// @access  Private
// @route   PUT /api/appointments/:id/status
// @access  Private
const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body; // 'completed' or 'cancelled' or 'scheduled' or 'pending'
    
    if (!['completed', 'cancelled', 'scheduled', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status transition' });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Check authority
    const isClient = req.user.id === appointment.clientId.toString();
    const isTherapist = req.user.id === appointment.therapistId.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isClient && !isTherapist && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this appointment' });
    }

    const oldStatus = appointment.sessionStatus;
    
    if (oldStatus === status) {
      return res.status(200).json({
        success: true,
        message: `Appointment status is already ${status}`,
        data: appointment
      });
    }

    appointment.sessionStatus = status;
    await appointment.save();

    // If session is transitioned to 'cancelled' and was previously 'scheduled' or 'pending', free up the therapist slot
    if (status === 'cancelled' && (oldStatus === 'scheduled' || oldStatus === 'pending')) {
      const therapistProfile = await Therapist.findOne({ userId: appointment.therapistId });
      if (therapistProfile) {
        const dateObj = new Date(appointment.appointmentDate);
        const selectedDay = dateObj.toLocaleDateString('en-US', { weekday: 'long' });

        const dayAvailability = therapistProfile.availability.find(
          (a) => a.dayOfWeek.toLowerCase() === selectedDay.toLowerCase()
        );

        if (dayAvailability) {
          const slot = dayAvailability.slots.find((s) => s.time === appointment.timeSlot);
          if (slot) {
            slot.isBooked = false;
            await therapistProfile.save();
          }
        }
      }
    }

    // Trigger notification
    let notificationRecipientId = null;
    let notificationType = '';
    let notificationMessage = '';

    const formattedDate = new Date(appointment.appointmentDate).toLocaleDateString(undefined, { dateStyle: 'medium' });

    if (status === 'scheduled' && oldStatus === 'pending') {
      // Therapist accepted booking request
      notificationRecipientId = appointment.clientId;
      notificationType = 'booking_accepted';
      notificationMessage = `Therapist ${req.user.name} accepted your appointment request on ${formattedDate} at ${appointment.timeSlot}`;
    } else if (status === 'cancelled') {
      if (req.user.role === 'therapist') {
        // Therapist cancelled or declined
        notificationRecipientId = appointment.clientId;
        notificationType = oldStatus === 'pending' ? 'booking_declined' : 'booking_cancelled';
        notificationMessage = `Therapist ${req.user.name} ${oldStatus === 'pending' ? 'declined your booking request' : 'cancelled the booking'} on ${formattedDate} at ${appointment.timeSlot}`;
      } else if (req.user.role === 'client') {
        // Client cancelled
        notificationRecipientId = appointment.therapistId;
        notificationType = 'booking_cancelled';
        notificationMessage = `Client ${req.user.name} cancelled the booking on ${formattedDate} at ${appointment.timeSlot}`;
      }
    }

    if (notificationRecipientId) {
      const newNotification = await Notification.create({
        recipientId: notificationRecipientId,
        senderId: req.user.id,
        appointmentId: appointment._id,
        type: notificationType,
        message: notificationMessage
      });

      const populatedNotification = await Notification.findById(newNotification._id)
        .populate('senderId', 'name avatar role')
        .populate('appointmentId');

      const io = req.app.get('io');
      if (io) {
        io.to(`user-${notificationRecipientId}`).emit('new-notification', populatedNotification);
      }
    }

    res.status(200).json({
      success: true,
      message: `Appointment status updated to ${status}`,
      data: appointment
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add or edit therapist session notes
// @route   PUT /api/appointments/:id/notes
// @access  Private (Therapist only)
const updateSessionNotes = async (req, res) => {
  try {
    const { sessionNotes } = req.body;

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Verify it belongs to active therapist
    if (appointment.therapistId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized. This is not your client session.' });
    }

    appointment.sessionNotes = sessionNotes;
    await appointment.save();

    res.status(200).json({
      success: true,
      message: 'Session summary notes saved successfully',
      data: appointment
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  bookAppointment,
  getAppointments,
  updateAppointmentStatus,
  updateSessionNotes
};
