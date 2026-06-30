const Message = require('../models/Message');
const User = require('../models/User');

// @desc    Get conversation history between current user and another user
// @route   GET /api/messages/:userId
// @access  Private
const getConversationHistory = async (req, res) => {
  try {
    const counterpartId = req.params.userId;
    const currentUserId = req.user.id;

    // Retrieve all messages between current user and counterpart
    const messages = await Message.find({
      $or: [
        { senderId: currentUserId, receiverId: counterpartId },
        { senderId: counterpartId, receiverId: currentUserId }
      ]
    }).sort({ createdAt: 1 });

    // Mark messages sent by counterpart to current user as read
    await Message.updateMany(
      { senderId: counterpartId, receiverId: currentUserId, isRead: false },
      { $set: { isRead: true } }
    );

    res.status(200).json({
      success: true,
      count: messages.length,
      data: messages
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get active chat list (contacts) for current user
// @route   GET /api/messages/contacts/active
// @access  Private
const getActiveChats = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    // Find all messages involving the current user
    const messages = await Message.find({
      $or: [{ senderId: currentUserId }, { receiverId: currentUserId }]
    }).sort({ createdAt: -1 });

    // Extract unique user IDs of counterparts
    const counterpartIds = new Set();
    messages.forEach((msg) => {
      const sId = msg.senderId.toString();
      const rId = msg.receiverId.toString();
      if (sId !== currentUserId) counterpartIds.add(sId);
      if (rId !== currentUserId) counterpartIds.add(rId);
    });

    // Resolve user details for all unique counterpart IDs
    const contacts = await User.find({ _id: { $in: Array.from(counterpartIds) } })
      .select('name email avatar role isVerified');

    // Attach latest message info and count unread messages
    const chatList = await Promise.all(
      contacts.map(async (contact) => {
        const lastMsg = await Message.findOne({
          $or: [
            { senderId: currentUserId, receiverId: contact._id },
            { senderId: contact._id, receiverId: currentUserId }
          ]
        }).sort({ createdAt: -1 });

        const unreadCount = await Message.countDocuments({
          senderId: contact._id,
          receiverId: currentUserId,
          isRead: false
        });

        return {
          contact,
          lastMessage: lastMsg ? lastMsg.message : '',
          lastMessageAt: lastMsg ? lastMsg.createdAt : null,
          unreadCount
        };
      })
    );

    // Sort by latest message date
    chatList.sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));

    res.status(200).json({
      success: true,
      data: chatList
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getConversationHistory,
  getActiveChats
};
