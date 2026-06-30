import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { authStart, authSuccess, authFailure } from '../redux/slices/authSlice';
import apiService from '../services/api';
import { connectSocket } from '../services/socket';
import { LogIn, Mail, Lock, Activity, Shield, User } from 'lucide-react';

const Login = () => {
  const [selectedRole, setSelectedRole] = useState('consultant');
  const [formData, setFormData] = useState({
    email: 'client@example.com',
    password: 'password123'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleRoleChange = (roleId, defaultEmail) => {
    setSelectedRole(roleId);
    setFormData({
      email: defaultEmail,
      password: 'password123'
    });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    dispatch(authStart());

    try {
      const response = await apiService.auth.login({
        email: formData.email,
        password: formData.password
      });
      if (response.data.success) {
        const { token, user } = response.data;
        
        // Verify role matches selection
        const expectedRole = selectedRole === 'consultant' ? 'client' : selectedRole;
        if (user.role !== expectedRole) {
          const userFriendlyRoleName = user.role === 'client' ? 'consultant' : user.role;
          setError(`Incorrect role. This account is registered as a ${userFriendlyRoleName}.`);
          dispatch(authFailure(`Role mismatch: expected ${expectedRole}, got ${user.role}`));
          setLoading(false);
          return;
        }

        // Save to Redux store & LocalStorage
        dispatch(authSuccess({ token, user }));
        
        // Connect Socket.io
        connectSocket(user._id);

        // Navigate to home/dashboard
        navigate('/');
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Login failed. Try again.';
      setError(errMsg);
      dispatch(authFailure(errMsg));

      // Handle unverified account redirection
      if (err.response?.status === 403 && err.response?.data?.isVerified === false) {
        navigate('/otp-verify', { state: { email: formData.email, otp: err.response.data.otp } });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4 py-12 bg-slate-50">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl shadow-slate-100 border border-slate-100">
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-8 h-8 text-primary-600" />
            <span className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
              SereneMind
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-800">Welcome Back</h2>
          <p className="text-sm text-slate-400 mt-1">Sign in to your private therapy session</p>
        </div>

        {/* Role Selector Tabs */}
        <div className="bg-slate-100 p-1 flex rounded-xl mb-6 gap-1">
          {[
            { id: 'consultant', label: 'Consultant', icon: User, defaultEmail: 'client@example.com' },
            { id: 'therapist', label: 'Therapist', icon: Activity, defaultEmail: 'therapist@example.com' },
            { id: 'admin', label: 'Admin', icon: Shield, defaultEmail: 'admin@example.com' }
          ].map((roleOption) => {
            const Icon = roleOption.icon;
            const isActive = selectedRole === roleOption.id;
            return (
              <button
                key={roleOption.id}
                type="button"
                onClick={() => handleRoleChange(roleOption.id, roleOption.defaultEmail)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-lg transition-all ${
                  isActive
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {roleOption.label}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-3 mb-6 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wide">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="john@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-primary-600 hover:underline"
              >
                Forgot?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="password"
                name="password"
                required
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 mt-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all disabled:opacity-50"
          >
            <LogIn className="w-5 h-5" />
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-sm text-center text-slate-500">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-primary-600 hover:underline">
            Register Now
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
