const Message = require('../models/Message');

// Store map of active users: userId -> socketId
const activeUsers = new Map();

const socketManager = (io) => {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Register user details
    socket.on('register-user', (userId) => {
      if (userId) {
        activeUsers.set(userId.toString(), socket.id);
        socket.join(`user-${userId}`);
        console.log(`User ${userId} registered on socket ${socket.id} and joined room user-${userId}`);
        io.emit('online-users', Array.from(activeUsers.keys()));
      }
    });

    // Real-time Chat Messaging
    socket.on('send-message', async (data) => {
      try {
        const { senderId, receiverId, message, attachmentUrl } = data;

        if (!senderId || !receiverId || !message) {
          return;
        }

        // Save message to database
        const savedMessage = await Message.create({
          senderId,
          receiverId,
          message,
          attachmentUrl: attachmentUrl || null,
          isRead: false
        });

        // Send to receiver if online
        const receiverSocketId = activeUsers.get(receiverId.toString());
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('receive-message', savedMessage);
        }

        // Send back confirmation to sender
        socket.emit('message-sent', savedMessage);
      } catch (error) {
        console.error('Socket message save error:', error.message);
      }
    });

    // Typing Indicators
    socket.on('typing', (data) => {
      const { senderId, receiverId, isTyping } = data;
      const receiverSocketId = activeUsers.get(receiverId.toString());
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing-status', { senderId, isTyping });
      }
    });

    // Read Receipts
    socket.on('mark-as-read', async (data) => {
      try {
        const { senderId, receiverId } = data; // senderId is the one who sent the message, receiverId is current user reading it
        await Message.updateMany(
          { senderId, receiverId, isRead: false },
          { $set: { isRead: true } }
        );

        const senderSocketId = activeUsers.get(senderId.toString());
        if (senderSocketId) {
          io.to(senderSocketId).emit('messages-read-receipt', { readerId: receiverId });
        }
      } catch (error) {
        console.error('Socket mark-as-read error:', error.message);
      }
    });

    // --- WebRTC Video Signalling ---

    // User joins a video session room
    socket.on('join-video-room', ({ roomId, userId, userName }) => {
      socket.join(roomId);
      console.log(`User ${userName} (${userId}) joined room ${roomId}`);
      
      // Notify other users in the room
      socket.to(roomId).emit('user-joined-video', { userId, userName, socketId: socket.id });
    });

    // Forward WebRTC SDP Offer
    socket.on('video-offer', ({ roomId, offer }) => {
      socket.to(roomId).emit('video-offer', { offer, senderSocketId: socket.id });
    });

    // Forward WebRTC SDP Answer
    socket.on('video-answer', ({ roomId, answer }) => {
      socket.to(roomId).emit('video-answer', { answer, senderSocketId: socket.id });
    });

    // Forward WebRTC ICE Candidates
    socket.on('video-ice-candidate', ({ roomId, candidate }) => {
      socket.to(roomId).emit('video-ice-candidate', { candidate, senderSocketId: socket.id });
    });

    // User leaves the video room or disconnects
    socket.on('leave-video-room', ({ roomId, userId }) => {
      socket.leave(roomId);
      console.log(`User ${userId} left room ${roomId}`);
      socket.to(roomId).emit('user-left-video', { userId });
    });

    // Disconnect handling
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
      
      // Clean up active user registration
      for (const [userId, sId] of activeUsers.entries()) {
        if (sId === socket.id) {
          activeUsers.delete(userId);
          console.log(`User ${userId} removed from active online list`);
          break;
        }
      }
      io.emit('online-users', Array.from(activeUsers.keys()));
    });
  });
};

module.exports = socketManager;
