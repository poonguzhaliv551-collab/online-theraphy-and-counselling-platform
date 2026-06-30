const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true
    },
    content: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['article', 'video', 'wellnessTip', 'guide'],
      default: 'article'
    },
    category: {
      type: String,
      default: 'General'
    },
    author: {
      type: String,
      default: 'Therapy Platform'
    },
    mediaUrl: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Resource', resourceSchema);
