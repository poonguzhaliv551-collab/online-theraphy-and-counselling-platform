const Therapist = require('../models/Therapist');
const User = require('../models/User');

// @desc    Get all approved therapists with filters
// @route   GET /api/therapists
// @access  Public
const getTherapists = async (req, res) => {
  try {
    const { specialization, search, minFee, maxFee, minExperience } = req.query;

    const query = { status: 'approved' };

    // Fee filtering
    if (minFee || maxFee) {
      query.sessionFee = {};
      if (minFee) query.sessionFee.$gte = Number(minFee);
      if (maxFee) query.sessionFee.$lte = Number(maxFee);
    }

    // Experience filtering
    if (minExperience) {
      query.experience = { $gte: Number(minExperience) };
    }

    // Specialization filtering
    if (specialization) {
      query.specialization = { $in: [new RegExp(specialization, 'i')] };
    }

    // Search query matches bio or name
    let userFilter = {};
    if (search) {
      userFilter = { name: new RegExp(search, 'i') };
    }

    // Find therapists
    let therapists = await Therapist.find(query).populate({
      path: 'userId',
      select: 'name email phone avatar isVerified',
      match: userFilter
    });

    // Filter out therapists where userId didn't match the name query
    therapists = therapists.filter((t) => t.userId !== null);

    res.status(200).json({
      success: true,
      count: therapists.length,
      data: therapists
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single therapist profile by User ID or Therapist ID
// @route   GET /api/therapists/:id
// @access  Public
const getTherapistById = async (req, res) => {
  try {
    let therapist = await Therapist.findById(req.params.id).populate('userId', 'name email phone avatar isVerified');
    
    // Fallback: try to find by User ID
    if (!therapist) {
      therapist = await Therapist.findOne({ userId: req.params.id }).populate('userId', 'name email phone avatar isVerified');
    }

    if (!therapist) {
      return res.status(404).json({ success: false, message: 'Therapist profile not found' });
    }

    res.status(200).json({
      success: true,
      data: therapist
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get active logged-in therapist's profile
// @route   GET /api/therapists/profile/me
// @access  Private
const getMyTherapistProfile = async (req, res) => {
  try {
    const therapist = await Therapist.findOne({ userId: req.user.id }).populate('userId', 'name email phone avatar');
    if (!therapist) {
      return res.status(404).json({ success: false, message: 'Therapist profile not found' });
    }
    res.status(200).json({ success: true, data: therapist });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update therapist profile
// @route   PUT /api/therapists/profile
// @access  Private (Therapist only)
const updateTherapistProfile = async (req, res) => {
  try {
    const { specialization, experience, sessionFee, bio, phone } = req.body;

    let therapist = await Therapist.findOne({ userId: req.user.id });

    if (!therapist) {
      return res.status(404).json({ success: false, message: 'Therapist profile not found' });
    }

    // Update Therapist fields
    therapist.specialization = specialization !== undefined ? specialization : therapist.specialization;
    therapist.experience = experience !== undefined ? Number(experience) : therapist.experience;
    therapist.sessionFee = sessionFee !== undefined ? Number(sessionFee) : therapist.sessionFee;
    therapist.bio = bio !== undefined ? bio : therapist.bio;

    await therapist.save();

    // Update User fields if requested
    if (phone !== undefined) {
      const user = await User.findById(req.user.id);
      user.phone = phone;
      await user.save();
    }

    const updatedProfile = await Therapist.findOne({ userId: req.user.id }).populate('userId', 'name email phone avatar');

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedProfile
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update therapist availability slots
// @route   PUT /api/therapists/availability
// @access  Private (Therapist only)
const updateAvailability = async (req, res) => {
  try {
    const { availability } = req.body;

    let therapist = await Therapist.findOne({ userId: req.user.id });
    if (!therapist) {
      return res.status(404).json({ success: false, message: 'Therapist profile not found' });
    }

    therapist.availability = availability;
    await therapist.save();

    res.status(200).json({
      success: true,
      message: 'Availability scheduler updated successfully',
      data: therapist.availability
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getTherapists,
  getTherapistById,
  getMyTherapistProfile,
  updateTherapistProfile,
  updateAvailability
};
