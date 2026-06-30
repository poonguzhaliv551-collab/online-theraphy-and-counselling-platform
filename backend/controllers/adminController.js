const User = require('../models/User');
const Therapist = require('../models/Therapist');
const Appointment = require('../models/Appointment');

// @desc    Get system-wide analytics metrics
// @route   GET /api/admin/metrics
// @access  Private (Admin only)
const getSystemMetrics = async (req, res) => {
  try {
    const totalClients = await User.countDocuments({ role: 'client' });
    const totalTherapists = await User.countDocuments({ role: 'therapist' });
    
    const approvedTherapists = await Therapist.countDocuments({ status: 'approved' });
    const pendingTherapists = await Therapist.countDocuments({ status: 'pending' });

    const totalAppointments = await Appointment.countDocuments();
    const completedAppointments = await Appointment.countDocuments({ sessionStatus: 'completed' });
    const cancelledAppointments = await Appointment.countDocuments({ sessionStatus: 'cancelled' });
    const scheduledAppointments = await Appointment.countDocuments({ sessionStatus: 'scheduled' });

    // Calculate revenue
    const revenueData = await Appointment.aggregate([
      { $match: { sessionStatus: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amountPaid' } } }
    ]);
    const totalRevenue = revenueData.length > 0 ? revenueData[0].total : 0;

    res.status(200).json({
      success: true,
      data: {
        totalClients,
        totalTherapists,
        approvedTherapists,
        pendingTherapists,
        totalAppointments,
        completedAppointments,
        cancelledAppointments,
        scheduledAppointments,
        totalRevenue
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get pending therapist profile verifications
// @route   GET /api/admin/therapists/pending
// @access  Private (Admin only)
const getPendingTherapists = async (req, res) => {
  try {
    const pending = await Therapist.find({ status: 'pending' }).populate('userId', 'name email avatar phone');
    res.status(200).json({
      success: true,
      count: pending.length,
      data: pending
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve or reject a therapist's profile
// @route   PUT /api/admin/therapists/:id/verify
// @access  Private (Admin only)
const verifyTherapist = async (req, res) => {
  try {
    const { status } = req.body; // 'approved' or 'rejected'

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid verification status' });
    }

    const therapist = await Therapist.findById(req.params.id);
    if (!therapist) {
      return res.status(404).json({ success: false, message: 'Therapist profile not found' });
    }

    therapist.status = status;
    await therapist.save();

    res.status(200).json({
      success: true,
      message: `Therapist profile is now ${status}`,
      data: therapist
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all users in the system
// @route   GET /api/admin/users
// @access  Private (Admin only)
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete or block a user (simple toggle validation / verification status)
// @route   PUT /api/admin/users/:id/toggle-verify
// @access  Private (Admin only)
const toggleUserVerify = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isVerified = !user.isVerified;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User verification status toggled to ${user.isVerified}`,
      data: user
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getSystemMetrics,
  getPendingTherapists,
  verifyTherapist,
  getAllUsers,
  toggleUserVerify
};
