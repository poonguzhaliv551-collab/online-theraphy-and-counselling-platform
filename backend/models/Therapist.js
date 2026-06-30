const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema({
  dayOfWeek: {
    type: String, // 'Monday', 'Tuesday', etc.
    required: true
  },
  slots: [
    {
      time: {
        type: String, // '09:00', '10:00', etc.
        required: true
      },
      isBooked: {
        type: Boolean,
        default: false
      }
    }
  ]
});

const therapistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    specialization: {
      type: [String],
      default: []
    },
    experience: {
      type: Number,
      required: [true, 'Please add experience in years'],
      default: 0
    },
    sessionFee: {
      type: Number,
      required: [true, 'Please add session fee'],
      default: 0
    },
    bio: {
      type: String,
      default: ''
    },
    availability: {
      type: [availabilitySchema],
      default: [
        {
          dayOfWeek: 'Monday',
          slots: [
            { time: '09:00', isBooked: false },
            { time: '10:00', isBooked: false },
            { time: '11:00', isBooked: false },
            { time: '14:00', isBooked: false },
            { time: '15:00', isBooked: false }
          ]
        },
        {
          dayOfWeek: 'Wednesday',
          slots: [
            { time: '09:00', isBooked: false },
            { time: '10:00', isBooked: false },
            { time: '11:00', isBooked: false },
            { time: '14:00', isBooked: false },
            { time: '15:00', isBooked: false }
          ]
        },
        {
          dayOfWeek: 'Friday',
          slots: [
            { time: '09:00', isBooked: false },
            { time: '10:00', isBooked: false },
            { time: '11:00', isBooked: false },
            { time: '14:00', isBooked: false },
            { time: '15:00', isBooked: false }
          ]
        }
      ]
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    rating: {
      type: Number,
      default: 5.0
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Therapist', therapistSchema);
