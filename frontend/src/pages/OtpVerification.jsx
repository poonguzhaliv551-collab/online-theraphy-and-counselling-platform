import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { authSuccess } from '../redux/slices/authSlice';
import apiService from '../services/api';
import { connectSocket } from '../services/socket';
import { KeyRound, ShieldAlert, Activity } from 'lucide-react';

const OtpVerification = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Attempt to pull email and otp from routing state passed during registration/login
    if (location.state && location.state.email) {
      setEmail(location.state.email);
    }
    if (location.state && location.state.otp) {
      setOtp(location.state.otp);
    }
  }, [location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await apiService.auth.verifyOtp({ email, otp });
      if (response.data.success) {
        setSuccess('Verification successful! Logging you in...');
        const { token, user } = response.data;
        
        setTimeout(() => {
          dispatch(authSuccess({ token, user }));
          connectSocket(user._id);
          navigate('/');
        }, 1500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP. Please try again.');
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
          <h2 className="text-xl font-bold text-slate-800">OTP Verification</h2>
          <p className="text-sm text-slate-400 mt-1">
            We have sent a verification code to your email. Check your server console log!
          </p>
        </div>

        {error && (
          <div className="p-3 mb-6 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-3 mb-6 text-sm text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-xl">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wide">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="john@example.com"
              disabled={!!(location.state && location.state.email)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block mb-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wide">
              6-Digit OTP Code
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 tracking-widest text-center text-lg font-bold placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full flex items-center justify-center gap-2 py-3 mt-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Verify & Log In'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default OtpVerification;
