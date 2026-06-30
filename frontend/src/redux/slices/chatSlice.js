import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  contacts: [],
  activeContact: null,
  messages: [],
  onlineUsers: [],
  partnerTyping: {} // userId -> boolean
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setContacts: (state, action) => {
      state.contacts = action.payload;
    },
    setActiveContact: (state, action) => {
      state.activeContact = action.payload;
    },
    setMessages: (state, action) => {
      state.messages = action.payload;
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload);
      
      // Update contacts list with last message text and timestamp
      const index = state.contacts.findIndex(
        (c) => c.contact._id === action.payload.senderId || c.contact._id === action.payload.receiverId
      );
      if (index !== -1) {
        state.contacts[index].lastMessage = action.payload.message;
        state.contacts[index].lastMessageAt = action.payload.createdAt;
        // Increment unread count if we are not actively viewing this contact
        let currentUserId = null;
        try {
          const savedUser = localStorage.getItem('user');
          if (savedUser) {
            currentUserId = JSON.parse(savedUser)?._id;
          }
        } catch (e) {
          console.error('Error parsing user from localStorage in chatSlice', e);
        }

        if (
          action.payload.senderId !== state.activeContact?._id &&
          action.payload.senderId !== currentUserId
        ) {
          state.contacts[index].unreadCount += 1;
        }
      }
    },
    markMessagesAsRead: (state, action) => {
      const counterpartId = action.payload;
      state.messages = state.messages.map((m) =>
        m.senderId === counterpartId ? { ...m, isRead: true } : m
      );
      
      // Clear unread count in contacts list
      const index = state.contacts.findIndex((c) => c.contact._id === counterpartId);
      if (index !== -1) {
        state.contacts[index].unreadCount = 0;
      }
    },
    setOnlineUsers: (state, action) => {
      state.onlineUsers = action.payload;
    },
    setPartnerTyping: (state, action) => {
      const { userId, isTyping } = action.payload;
      state.partnerTyping[userId] = isTyping;
    },
    clearChatState: (state) => {
      state.contacts = [];
      state.activeContact = null;
      state.messages = [];
      state.onlineUsers = [];
      state.partnerTyping = {};
    }
  }
});

export const {
  setContacts,
  setActiveContact,
  setMessages,
  addMessage,
  markMessagesAsRead,
  setOnlineUsers,
  setPartnerTyping,
  clearChatState
} = chatSlice.actions;

export default chatSlice.reducer;
