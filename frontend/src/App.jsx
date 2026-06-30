import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { authSuccess, logout } from './redux/slices/authSlice';
import { setOnlineUsers } from './redux/slices/chatSlice';
import apiService from './services/api';
import { getSocket, connectSocket, disconnectSocket } from './services/socket';

// Components & Layout
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import OtpVerification from './pages/OtpVerification';
import ForgotPassword from './pages/ForgotPassword';

import ClientDashboard from './pages/ClientDashboard';
import TherapistDashboard from './pages/TherapistDashboard';
import AdminDashboard from './pages/AdminDashboard';

import TherapistSearch from './pages/TherapistSearch';
import TherapistDetails from './pages/TherapistDetails';
import AppointmentsList from './pages/AppointmentsList';
import ChatPage from './pages/ChatPage';
import Assessment from './pages/Assessment';
import VideoSession from './pages/VideoSession';
import ResourceLibrary from './pages/ResourceLibrary';
import ProfileManagement from './pages/ProfileManagement';
import TherapistVerification from './pages/TherapistVerification';
import UserManagement from './pages/UserManagement';

const App = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, user } = useSelector((state) => state.auth);
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [appInitializing, setAppInitializing] = useState(true);

  // Auto-authenticate & initialize Socket connections on mount
  useEffect(() => {
    const initializeUserSession = async () => {
      const savedToken = localStorage.getItem('token');
      if (savedToken) {
        try {
          const res = await apiService.auth.me();
          if (res.data.success) {
            dispatch(authSuccess({ token: savedToken, user: res.data.user }));
            
            // Connect Socket.io
            const socket = connectSocket(res.data.user._id);
            socket.on('online-users', (users) => {
              dispatch(setOnlineUsers(users));
            });
          }
        } catch (err) {
          console.error('Session restoration failed:', err);
          dispatch(logout());
          disconnectSocket();
        }
      }
      setAppInitializing(false);
    };

    initializeUserSession();

    return () => {
      disconnectSocket();
    };
  }, [dispatch]);

  // Bind live socket listeners once user is successfully authenticated
  useEffect(() => {
    if (!token || !user) return;
    const socket = getSocket();
    if (socket && !socket.connected) {
      connectSocket(user._id);
      socket.on('online-users', (users) => {
        dispatch(setOnlineUsers(users));
      });
    }
  }, [token, user, dispatch]);

  if (appInitializing) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <span className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold text-slate-400">Loading SereneMind...</span>
        </div>
      </div>
    );
  }

  // Dashboard router based on user roles
  const RenderRoleDashboard = () => {
    if (!user) return <Navigate to="/login" replace />;
    
    switch (user.role) {
      case 'client':
        return <ClientDashboard />;
      case 'therapist':
        return <TherapistDashboard />;
      case 'admin':
        return <AdminDashboard />;
      default:
        return <Navigate to="/login" replace />;
    }
  };

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route
        path="/login"
        element={!token ? <Login /> : <Navigate to="/" replace />}
      />
      <Route
        path="/register"
        element={!token ? <Register /> : <Navigate to="/" replace />}
      />
      <Route path="/otp-verify" element={<OtpVerification />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Protected Main Workspace Routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <div className="flex h-screen overflow-hidden bg-slate-50">
              <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
              
              <div className="flex-1 flex flex-col overflow-hidden">
                <Navbar onToggleSidebar={() => setSidebarOpen(true)} />
                
                <main className="flex-1 overflow-y-auto px-6 py-8">
                  <Routes>
                    {/* Dynamic Home dashboard based on roles */}
                    <Route path="/" element={<RenderRoleDashboard />} />

                    {/* Shared routes */}
                    <Route path="/appointments" element={<AppointmentsList />} />
                    <Route path="/chat" element={<ChatPage />} />
                    <Route path="/video-session/:roomId" element={<VideoSession />} />
                    <Route path="/resources" element={<ResourceLibrary />} />

                    {/* Client specific routes */}
                    <Route
                      path="/search"
                      element={
                        <ProtectedRoute allowedRoles={['client']}>
                          <TherapistSearch />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/therapist/:id"
                      element={
                        <ProtectedRoute allowedRoles={['client']}>
                          <TherapistDetails />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/assessments"
                      element={
                        <ProtectedRoute allowedRoles={['client']}>
                          <Assessment />
                        </ProtectedRoute>
                      }
                    />

                    {/* Therapist specific routes */}
                    <Route
                      path="/therapist-profile"
                      element={
                        <ProtectedRoute allowedRoles={['therapist']}>
                          <ProfileManagement />
                        </ProtectedRoute>
                      }
                    />

                    {/* Admin specific routes */}
                    <Route
                      path="/admin-verify"
                      element={
                        <ProtectedRoute allowedRoles={['admin']}>
                          <TherapistVerification />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin-users"
                      element={
                        <ProtectedRoute allowedRoles={['admin']}>
                          <UserManagement />
                        </ProtectedRoute>
                      }
                    />

                    {/* Catch all fallback */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
              </div>
            </div>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};

export default App;
