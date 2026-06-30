import React, { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setContacts, setActiveContact, setMessages, addMessage, markMessagesAsRead, setPartnerTyping } from '../redux/slices/chatSlice';
import apiService from '../services/api';
import { getSocket } from '../services/socket';
import { Send, User, ShieldAlert, Sparkles, MessageSquare, AlertCircle, FileUp } from 'lucide-react';

const ChatPage = () => {
  const dispatch = useDispatch();
  const socket = getSocket();

  const { user } = useSelector((state) => state.auth);
  const { contacts, activeContact, messages, partnerTyping, onlineUsers } = useSelector((state) => state.chat);

  const [messageText, setMessageText] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [typingState, setTypingState] = useState(false);
  
  const chatBottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Fetch active contacts list on mount
  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const res = await apiService.messages.getActiveChats();
        if (res.data.success) {
          dispatch(setContacts(res.data.data));
        }
      } catch (err) {
        console.error('Error fetching contacts:', err);
      }
    };

    fetchContacts();
  }, [dispatch, activeContact]);

  // Load conversation history when active contact changes
  useEffect(() => {
    if (!activeContact) return;

    const fetchHistory = async () => {
      setLoadingHistory(true);
      try {
        const res = await apiService.messages.getById(activeContact._id);
        if (res.data.success) {
          dispatch(setMessages(res.data.data));
          
          // Emit socket read notification
          socket.emit('mark-as-read', {
            senderId: activeContact._id,
            receiverId: user._id
          });
          dispatch(markMessagesAsRead(activeContact._id));
        }
      } catch (err) {
        console.error('Error fetching history:', err);
      } finally {
        setLoadingHistory(false);
      }
    };

    fetchHistory();
  }, [activeContact, dispatch, socket, user._id]);

  // Handle auto-scroll to bottom on new messages
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Setup live socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = (msg) => {
      // If message is from currently viewed contact, add to chat and mark read
      if (activeContact && msg.senderId === activeContact._id) {
        dispatch(addMessage(msg));
        socket.emit('mark-as-read', {
          senderId: activeContact._id,
          receiverId: user._id
        });
        dispatch(markMessagesAsRead(activeContact._id));
      } else {
        // Just add to message cache and contact unread counts
        dispatch(addMessage(msg));
      }
    };

    const handleTypingStatus = ({ senderId, isTyping }) => {
      dispatch(setPartnerTyping({ userId: senderId, isTyping }));
    };

    const handleReadReceipt = ({ readerId }) => {
      if (activeContact && readerId === activeContact._id) {
        dispatch(markMessagesAsRead(readerId));
      }
    };

    socket.on('receive-message', handleReceiveMessage);
    socket.on('typing-status', handleTypingStatus);
    socket.on('messages-read-receipt', handleReadReceipt);

    return () => {
      socket.off('receive-message', handleReceiveMessage);
      socket.off('typing-status', handleTypingStatus);
      socket.off('messages-read-receipt', handleReadReceipt);
    };
  }, [socket, activeContact, dispatch, user._id]);

  // Send message handler
  const handleSend = (e) => {
    e.preventDefault();
    if (!messageText.trim() || !activeContact) return;

    const msgData = {
      senderId: user._id,
      receiverId: activeContact._id,
      message: messageText.trim()
    };

    // Emit message to server socket
    socket.emit('send-message', msgData);

    // Also append locally immediately to keep UX snappy
    const localMsg = {
      ...msgData,
      _id: Math.random().toString(),
      isRead: false,
      createdAt: new Date().toISOString()
    };
    dispatch(addMessage(localMsg));
    setMessageText('');

    // Clear typing indicators
    if (typingState) {
      socket.emit('typing', { senderId: user._id, receiverId: activeContact._id, isTyping: false });
      setTypingState(false);
    }
  };

  // Manage Typing status trigger
  const handleKeyDown = () => {
    if (!activeContact) return;

    if (!typingState) {
      setTypingState(true);
      socket.emit('typing', { senderId: user._id, receiverId: activeContact._id, isTyping: true });
    }

    // Reset typing timeout
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setTypingState(false);
      socket.emit('typing', { senderId: user._id, receiverId: activeContact._id, isTyping: false });
    }, 2000);
  };

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-10rem)] flex bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden">
      {/* Active Chats Sidebar */}
      <div className="w-1/3 border-r border-slate-100 flex flex-col h-full bg-slate-50/50">
        <div className="p-4 border-b border-slate-100 bg-white">
          <h2 className="font-bold text-slate-800 flex items-center gap-1.5">
            <MessageSquare className="w-5 h-5 text-primary-500" />
            Chat Inbox
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {contacts.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8 italic">
              No conversations active. Book a session to start messaging.
            </p>
          ) : (
            contacts.map((c) => {
              const isOnline = onlineUsers.includes(c.contact._id);
              const isActive = activeContact?._id === c.contact._id;

              return (
                <button
                  key={c.contact._id}
                  onClick={() => dispatch(setActiveContact(c.contact))}
                  className={`w-full text-left p-3 flex gap-3 items-center rounded-2xl transition-all ${
                    isActive ? 'bg-primary-600 text-white shadow-sm' : 'hover:bg-slate-100 text-slate-700 bg-white border border-slate-100/50'
                  }`}
                >
                  <div className="relative">
                    <img
                      src={c.contact.avatar}
                      alt={c.contact.name}
                      className="w-10 h-10 rounded-full object-cover border border-slate-200"
                    />
                    <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 ${
                      isActive ? 'border-primary-600' : 'border-white'
                    } ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <h4 className={`text-xs font-bold truncate ${isActive ? 'text-white' : 'text-slate-800'}`}>
                        {c.contact.name}
                      </h4>
                      {c.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold text-white bg-rose-500 rounded-full">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className={`text-[10px] truncate ${isActive ? 'text-primary-100' : 'text-slate-400'}`}>
                      {c.lastMessage || 'Start a conversation...'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Messaging Window */}
      <div className="flex-1 flex flex-col h-full bg-white">
        {activeContact ? (
          <>
            {/* Contact Header */}
            <div className="p-4 border-b border-slate-100 bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={activeContact.avatar}
                  alt={activeContact.name}
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-800 leading-tight">{activeContact.name}</h3>
                  <span className="text-[10px] font-semibold text-slate-400 capitalize">{activeContact.role}</span>
                </div>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/20">
              {loadingHistory ? (
                <div className="flex items-center justify-center h-full">
                  <span className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <>
                  {messages.map((m) => {
                    const isSelf = m.senderId === user._id;
                    return (
                      <div
                        key={m._id}
                        className={`flex ${isSelf ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] p-3 rounded-2xl text-xs leading-normal shadow-sm border ${
                            isSelf
                              ? 'bg-primary-600 border-primary-600 text-white rounded-br-none'
                              : 'bg-white border-slate-100 text-slate-700 rounded-bl-none'
                          }`}
                        >
                          <p>{m.message}</p>
                          <div className="flex justify-between items-center mt-1 text-[8px]">
                            <span className={isSelf ? 'text-primary-200' : 'text-slate-400'}>
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                            {isSelf && (
                              <span className={m.isRead ? 'text-accent-300 font-bold ml-2' : 'text-primary-300 ml-2'}>
                                {m.isRead ? 'Read' : 'Sent'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {/* Typing Indicator */}
                  {partnerTyping[activeContact._id] && (
                    <div className="flex justify-start">
                      <div className="bg-white border border-slate-100 p-3 rounded-2xl rounded-bl-none text-slate-400 text-xs flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                      </div>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </>
              )}
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSend} className="p-3 border-t border-slate-100 bg-white flex gap-2 items-center">
              <input
                type="text"
                value={messageText}
                onKeyDown={handleKeyDown}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />
              <button
                type="submit"
                className="p-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition-all shadow-sm"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/10">
            <MessageSquare className="w-12 h-12 text-slate-200 mb-2" />
            <h3 className="text-base font-bold text-slate-800">No Chat Selected</h3>
            <p className="text-xs text-slate-400 max-w-xs mt-1">
              Select an active thread from the panel to open clinical messaging rooms.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatPage;
