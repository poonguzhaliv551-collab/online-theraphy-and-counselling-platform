const mongoose = require('mongoose');
const User = require('./models/User');
const Therapist = require('./models/Therapist');

const usersToSeed = [
  {
    name: 'Client User',
    email: 'client@example.com',
    password: 'password123',
    role: 'client',
    phone: '+1234567890',
    isVerified: true
  },
  {
    name: 'Therapist User',
    email: 'therapist@example.com',
    password: 'password123',
    role: 'therapist',
    phone: '+1987654321',
    isVerified: true
  },
  {
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'password123',
    role: 'admin',
    phone: '+1122334455',
    isVerified: true
  }
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/therapy-platform');
    console.log('Connected to MongoDB.');

    for (const u of usersToSeed) {
      let user = await User.findOne({ email: u.email });
      if (user) {
        console.log(`User ${u.email} already exists. Updating to be verified and setting details...`);
        user.name = u.name;
        user.password = u.password; // Triggers pre-save hash hook
        user.role = u.role;
        user.phone = u.phone;
        user.isVerified = true;
        user.otp = null;
        user.otpExpires = null;
        await user.save();
      } else {
        console.log(`Creating new user: ${u.email}`);
        user = await User.create(u);
      }

      if (user.role === 'therapist') {
        let therapist = await Therapist.findOne({ userId: user._id });
        if (!therapist) {
          console.log(`Creating therapist profile for ${u.email}...`);
          await Therapist.create({
            userId: user._id,
            specialization: ['Anxiety', 'Depression', 'CBT'],
            experience: 5,
            sessionFee: 75,
            bio: 'I am a professional licensed therapist with 5 years of experience specializing in Cognitive Behavioral Therapy (CBT), Anxiety, and Depression.',
            status: 'approved' // Set to approved so they are immediately active and bookable!
          });
        } else {
          console.log(`Therapist profile for ${u.email} already exists. Ensuring it is approved...`);
          therapist.status = 'approved';
          await therapist.save();
        }
      }
    }

    console.log('Seeding completed successfully!');
    await mongoose.disconnect();
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seed();
