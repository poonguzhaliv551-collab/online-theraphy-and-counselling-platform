const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/therapy-platform');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    console.warn('WARNING: MongoDB is not running or unreachable. Please ensure MongoDB is started locally, or provide a valid MONGO_URI in backend/.env.');
    console.warn('The server will start but database operations will fail until MongoDB is active.');
  }
};

module.exports = connectDB;
