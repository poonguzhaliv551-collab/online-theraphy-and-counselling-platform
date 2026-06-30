require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorMiddleware');
const socketManager = require('./sockets/socketManager');

// Route files
const authRoutes = require('./routes/authRoutes');
const therapistRoutes = require('./routes/therapistRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const chatRoutes = require('./routes/chatRoutes');
const assessmentRoutes = require('./routes/assessmentRoutes');
const resourceRoutes = require('./routes/resourceRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

// Initialize DB Connection
connectDB();

const app = express();
const server = http.createServer(app);

// Configure CORS
app.use(
  cors({
    origin: '*', // For local dev compatibility, accept all. Can restrict in production
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  })
);

// Express JSON and Form Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Default Entry Route
app.get('/', (req, res) => {
  res.json({ message: 'Online Therapy & Counseling Platform API is active.' });
});

// Map API Routes
app.use('/api/auth', authRoutes);
app.use('/api/therapists', therapistRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/messages', chatRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// Socket.io Server Setup
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.set('io', io);

// Attach sockets manager
socketManager(io);

// Error Middleware Handling
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
