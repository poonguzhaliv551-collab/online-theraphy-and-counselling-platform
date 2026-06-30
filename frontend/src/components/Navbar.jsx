import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../redux/slices/authSlice';
import { clearChatState } from '../redux/slices/chatSlice';
import { clearAppointmentState, updateAppointmentStatusSuccess } from '../redux/slices/appointmentSlice';
import { disconnectSocket, getSocket } from '../services/socket';
import apiService from '../services/api';
import { LogOut, User, Activity, Menu, Bell, Check, X } from 'lucide-react';

const Navbar = ({ onToggleSidebar }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { onlineUsers } = useSelector((state) => state.chat);

  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const handleLogout = () => {
    disconnectSocket();
    dispatch(logout());
    dispatch(clearChatState());
    dispatch(clearAppointmentState());
  };

  const isSocketConnected = user && onlineUsers.includes(user._id);

  // Fetch notifications from the server
  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const res = await apiService.notifications.list();
      if (res.data.success) {
        setNotifications(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  // Mark a single notification as read
  const handleMarkRead = async (id) => {
    try {
      const res = await apiService.notifications.markRead(id);
      if (res.data.success) {
        setNotifications((prev) =>
          prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    try {
      const res = await apiService.notifications.markAllRead();
      if (res.data.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Accept therapist booking request
  const handleAcceptBooking = async (appointmentId, notificationId) => {
    try {
      const res = await apiService.appointments.updateStatus(appointmentId, 'scheduled');
      if (res.data.success) {
        dispatch(updateAppointmentStatusSuccess(res.data.data));
        // Mark the notification as read
        await apiService.notifications.markRead(notificationId);
        // Refresh notifications to sync appointment statuses
        fetchNotifications();
      }
    } catch (err) {
      console.error('Accept booking error:', err);
    }
  };

  // Decline therapist booking request
  const handleDeclineBooking = async (appointmentId, notificationId) => {
    try {
      const res = await apiService.appointments.updateStatus(appointmentId, 'cancelled');
      if (res.data.success) {
        dispatch(updateAppointmentStatusSuccess(res.data.data));
        // Mark the notification as read
        await apiService.notifications.markRead(notificationId);
        // Refresh notifications to sync appointment statuses
        fetchNotifications();
      }
    } catch (err) {
      console.error('Decline booking error:', err);
    }
  };

  // Load notifications on component mount
  useEffect(() => {
    fetchNotifications();
  }, [user]);

  // Click outside dropdown logic
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Listen for socket events
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    if (socket) {
      const handleNewNotification = (notification) => {
        setNotifications((prev) => [notification, ...prev]);
      };
      socket.on('new-notification', handleNewNotification);
      return () => {
        socket.off('new-notification', handleNewNotification);
      };
    }
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between w-full h-16 px-6 bg-white border-b border-slate-100 shadow-sm">
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="p-2 text-slate-500 rounded-lg lg:hidden hover:bg-slate-50 focus:outline-none"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Activity className="w-6 h-6 text-primary-600" />
          <span className="text-xl font-bold bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
            SereneMind
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Socket Status Indicator */}
        <div className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full bg-slate-50 text-slate-600 border border-slate-200">
          <span className={`w-2.5 h-2.5 rounded-full ${isSocketConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
          {isSocketConnected ? 'Connected' : 'Offline'}
        </div>

        {/* Notifications Bell with Dropdown */}
        {user && (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-50 transition-colors relative"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4.5 h-4.5 bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center rounded-full ring-2 ring-white animate-pulse min-w-[18px] px-0.5">
                  {unreadCount}
                </span>
              )}
            </button>

            {showDropdown && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-100 rounded-3xl shadow-xl z-50 overflow-hidden flex flex-col max-h-[450px]">
                {/* Header */}
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-sm">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-xs text-primary-600 hover:underline font-semibold"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs italic">
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`p-4 transition-all flex items-start gap-3 ${
                          n.isRead ? 'bg-white' : 'bg-primary-50/30 hover:bg-primary-50/50'
                        }`}
                      >
                        <img
                          src={n.senderId?.avatar}
                          alt={n.senderId?.name}
                          className="w-8 h-8 rounded-full object-cover border border-slate-200 mt-0.5 flex-shrink-0"
                        />
                        <div className="flex-1 space-y-1.5 min-w-0">
                          <p className="text-xs text-slate-700 leading-normal font-medium break-words">
                            {n.message}
                          </p>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] text-slate-400">
                              {new Date(n.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })} at {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {!n.isRead && (
                              <button
                                onClick={() => handleMarkRead(n._id)}
                                className="text-[10px] text-primary-600 font-bold hover:underline"
                              >
                                Mark read
                              </button>
                            )}
                          </div>

                          {/* Action panel for pending therapist requests */}
                          {n.type === 'booking_request' && n.appointmentId && n.appointmentId.sessionStatus === 'pending' && user.role === 'therapist' && (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                onClick={() => handleAcceptBooking(n.appointmentId._id, n._id)}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg transition-all shadow-sm"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => handleDeclineBooking(n.appointmentId._id, n._id)}
                                className="px-3 py-1 border border-rose-200 hover:bg-rose-50 text-rose-600 text-[10px] font-bold rounded-lg transition-all"
                              >
                                Decline
                              </button>
                            </div>
                          )}

                          {/* Dynamic appointment status if updated */}
                          {n.type === 'booking_request' && n.appointmentId && n.appointmentId.sessionStatus !== 'pending' && (
                            <div className="text-[10px] font-bold text-slate-400 capitalize pt-1 flex items-center gap-1">
                              <span className={`w-1.5 h-1.5 rounded-full ${n.appointmentId.sessionStatus === 'scheduled' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                              <span>Request {n.appointmentId.sessionStatus === 'scheduled' ? 'Accepted' : n.appointmentId.sessionStatus}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* User Card */}
        {user && (
          <div className="flex items-center gap-3 pl-4 border-l border-slate-150">
            <img
              src={user.avatar}
              alt={user.name}
              className="w-9 h-9 rounded-full object-cover border-2 border-primary-500/20"
            />
            <div className="hidden md:flex flex-col text-left">
              <span className="text-sm font-semibold text-slate-800 leading-tight">
                {user.name}
              </span>
              <span className="text-xs font-medium text-slate-400 capitalize">
                {user.role}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors ml-2"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
