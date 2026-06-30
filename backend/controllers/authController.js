const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Therapist = require('../models/Therapist');

// Helper to generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'supersecretkeyfortestingonlinecounseling', {
    expiresIn: '30d'
  });
};

// Helper to generate a 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;

    const otpCode = generateOTP();
    const otpExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    const userExists = await User.findOne({ email });
    if (userExists) {
      if (userExists.isVerified) {
        return res.status(400).json({ success: false, message: 'User already exists' });
      }

      // Update existing unverified user details and send new OTP
      userExists.name = name;
      userExists.password = password; // mongoose pre-save hook will hash this
      userExists.role = role || 'client';
      userExists.phone = phone || '';
      userExists.otp = otpCode;
      userExists.otpExpires = otpExpires;
      await userExists.save();

      // If user is a therapist, create therapist details object if it doesn't exist
      if (userExists.role === 'therapist') {
        const therapistExists = await Therapist.findOne({ userId: userExists._id });
        if (!therapistExists) {
          await Therapist.create({
            userId: userExists._id,
            specialization: [],
            experience: 0,
            sessionFee: 0,
            bio: '',
            status: 'pending'
          });
        }
      }

      // Log OTP code for local development/testing convenience
      console.log(`\n======================================================`);
      console.log(`[OTP VERIFICATION EMAIL MOCK - RE-REGISTRATION]`);
      console.log(`To: ${email}`);
      console.log(`Message: Your OTP is: ${otpCode}. It expires in 15 minutes.`);
      console.log(`======================================================\n`);

      return res.status(201).json({
        success: true,
        message: 'Registration initiated. OTP code sent to your email (check server log!).',
        email: userExists.email,
        otp: process.env.NODE_ENV !== 'production' ? otpCode : undefined
      });
    }

    // Create base user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'client',
      phone: phone || '',
      otp: otpCode,
      otpExpires,
      isVerified: false
    });

    if (user) {
      // If user is a therapist, create therapist details object
      if (user.role === 'therapist') {
        await Therapist.create({
          userId: user._id,
          specialization: [],
          experience: 0,
          sessionFee: 0,
          bio: '',
          status: 'pending'
        });
      }

      // Log OTP code for local development/testing convenience
      console.log(`\n======================================================`);
      console.log(`[OTP VERIFICATION EMAIL MOCK]`);
      console.log(`To: ${email}`);
      console.log(`Message: Your OTP is: ${otpCode}. It expires in 15 minutes.`);
      console.log(`======================================================\n`);

      res.status(201).json({
        success: true,
        message: 'Registration initiated. OTP code sent to your email (check server log!).',
        email: user.email,
        otp: process.env.NODE_ENV !== 'production' ? otpCode : undefined
      });
    } else {
      res.status(400).json({ success: false, message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Verify OTP code
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ success: false, message: 'User is already verified' });
    }

    if (user.otp !== otp || user.otpExpires < Date.now()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP code' });
    }

    user.isVerified = true;
    user.otp = null;
    user.otpExpires = null;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Email verified successfully! You can now log in.',
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check verification status
    if (!user.isVerified) {
      // Re-trigger OTP
      const otpCode = generateOTP();
      user.otp = otpCode;
      user.otpExpires = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();

      console.log(`\n======================================================`);
      console.log(`[OTP VERIFICATION EMAIL MOCK]`);
      console.log(`To: ${email}`);
      console.log(`Message: Your verification OTP is: ${otpCode}. It expires in 15 minutes.`);
      console.log(`======================================================\n`);

      return res.status(403).json({
        success: false,
        message: 'Account not verified. A new OTP code has been sent (check server logs).',
        isVerified: false,
        email: user.email,
        otp: process.env.NODE_ENV !== 'production' ? otpCode : undefined
      });
    }

    // If therapist, fetch their profile status
    let therapistProfile = null;
    if (user.role === 'therapist') {
      therapistProfile = await Therapist.findOne({ userId: user._id });
    }

    res.json({
      success: true,
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
        isVerified: user.isVerified,
        therapistStatus: therapistProfile ? therapistProfile.status : null
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Forgot Password - Request OTP
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found with this email' });
    }

    const otpCode = generateOTP();
    user.otp = otpCode;
    user.otpExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    console.log(`\n======================================================`);
    console.log(`[PASSWORD RESET OTP EMAIL MOCK]`);
    console.log(`To: ${email}`);
    console.log(`Message: Reset password verification OTP: ${otpCode}`);
    console.log(`======================================================\n`);

    res.status(200).json({
      success: true,
      message: 'Password reset OTP sent (check server logs).',
      otp: process.env.NODE_ENV !== 'production' ? otpCode : undefined
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reset Password with OTP
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.otp !== otp || user.otpExpires < Date.now()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Update password
    user.password = newPassword;
    user.otp = null;
    user.otpExpires = null;
    user.isVerified = true; // Ensure they are verified if password reset is successful
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password reset successful! You can now log in with your new password.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get Current Logged in User Profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    let therapistProfile = null;
    if (user.role === 'therapist') {
      therapistProfile = await Therapist.findOne({ userId: user._id });
    }

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
        isVerified: user.isVerified,
        therapistStatus: therapistProfile ? therapistProfile.status : null
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  registerUser,
  verifyOtp,
  loginUser,
  forgotPassword,
  resetPassword,
  getMe
};
