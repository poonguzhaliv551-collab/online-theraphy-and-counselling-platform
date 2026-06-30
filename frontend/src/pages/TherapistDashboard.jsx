import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { appointmentStart, appointmentSuccess, appointmentFailure, updateAppointmentStatusSuccess } from '../redux/slices/appointmentSlice';
import apiService from '../services/api';
import {
  Calendar,
  MessageSquare,
  DollarSign,
  TrendingUp,
  UserCheck,
  CheckCircle,
  XCircle,
  FileText,
  AlertCircle
} from 'lucide-react';

const TherapistDashboard = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { appointments, loading } = useSelector((state) => state.appointments);

  const [metrics, setMetrics] = useState({
    totalEarnings: 0,
    completedSessions: 0,
    scheduledSessions: 0
  });

  useEffect(() => {
    const fetchTherapistData = async () => {
      dispatch(appointmentStart());
      try {
        const response = await apiService.appointments.list();
        if (response.data.success) {
          const list = response.data.data;
          dispatch(appointmentSuccess(list));

          // Calculate basic metrics
          const completed = list.filter((a) => a.sessionStatus === 'completed');
          const scheduled = list.filter((a) => a.sessionStatus === 'scheduled');
          const earnings = completed.reduce((sum, item) => sum + item.amountPaid, 0);

          setMetrics({
            totalEarnings: earnings,
            completedSessions: completed.length,
            scheduledSessions: scheduled.length
          });
        }
      } catch (err) {
        dispatch(appointmentFailure(err.message));
      }
    };

    fetchTherapistData();
  }, [dispatch]);

  const handleStatusChange = async (id, status) => {
    try {
      const res = await apiService.appointments.updateStatus(id, status);
      if (res.data.success) {
        dispatch(updateAppointmentStatusSuccess(res.data.data));
        
        // Refresh metrics
        const updatedList = appointments.map((a) =>
          a._id === id ? { ...a, sessionStatus: status } : a
        );
        const completed = updatedList.filter((a) => a.sessionStatus === 'completed');
        const scheduled = updatedList.filter((a) => a.sessionStatus === 'scheduled');
        const earnings = completed.reduce((sum, item) => sum + item.amountPaid, 0);

        setMetrics({
          totalEarnings: earnings,
          completedSessions: completed.length,
          scheduledSessions: scheduled.length
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const activeAppointments = appointments.filter((a) => a.sessionStatus === 'scheduled' || a.sessionStatus === 'pending');

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Pending Approval warning banner */}
      {user?.therapistStatus === 'pending' && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600" />
          <div>
            <h4 className="font-bold text-sm">Account Pending Verification</h4>
            <p className="text-xs text-amber-700 mt-0.5 leading-normal">
              Your therapeutic credentials are currently under administrative audit. Clients will be able to book sessions with you once your license is approved. In the meantime, you can complete your biography and slot configurations.
            </p>
          </div>
        </div>
      )}

      {/* Greeting Banner */}
      <div className="p-6 md:p-8 bg-slate-900 rounded-3xl text-white shadow-lg">
        <div className="max-w-xl space-y-2">
          <span className="px-3 py-1 text-xs font-semibold bg-primary-600 rounded-full">Therapist Console</span>
          <h1 className="text-3xl font-extrabold tracking-tight">Professional Workspace</h1>
          <p className="text-slate-400 text-sm">
            Access secure telemedicine suites, client chats, and scheduler grids.
          </p>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Total Earnings
            </span>
            <p className="text-2xl font-bold text-slate-800">${metrics.totalEarnings}</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Sessions Completed
            </span>
            <p className="text-2xl font-bold text-slate-800">{metrics.completedSessions}</p>
          </div>
          <div className="p-3 bg-primary-50 text-primary-600 rounded-2xl">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Scheduled Sessions
            </span>
            <p className="text-2xl font-bold text-slate-800">{metrics.scheduledSessions}</p>
          </div>
          <div className="p-3 bg-accent-50 text-accent-600 rounded-2xl">
            <Calendar className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Booking Requests Queue */}
      <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm">
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary-500" />
          Scheduled Appointments & Requests
        </h2>

        {loading ? (
          <div className="flex items-center justify-center py-10">
            <span className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : activeAppointments.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-10">
            <Calendar className="w-10 h-10 text-slate-200 mb-2" />
            <p className="text-sm font-semibold text-slate-500">No scheduled sessions</p>
            <p className="text-xs text-slate-400 max-w-sm mt-1">
              Active sessions will show up here once approved.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase">
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Date / Slot</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 text-sm text-slate-700">
                {activeAppointments.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50/50">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={a.clientId.avatar}
                          alt={a.clientId.name}
                          className="w-9 h-9 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <p className="font-semibold text-slate-800">{a.clientId.name}</p>
                          <p className="text-xs text-slate-400">{a.clientId.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-800">
                          {new Date(a.appointmentDate).toLocaleDateString(undefined, {
                            dateStyle: 'medium'
                          })}
                        </p>
                        {a.sessionStatus === 'pending' && (
                          <span className="px-2 py-0.5 text-[10px] font-bold text-amber-700 bg-amber-50 rounded-full border border-amber-100 animate-pulse">
                            Pending
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 capitalize">{a.timeSlot} slot</p>
                    </td>
                    <td className="py-4 px-4">
                      {a.sessionStatus === 'pending' ? (
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleStatusChange(a._id, 'scheduled')}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all shadow-sm"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleStatusChange(a._id, 'cancelled')}
                            className="px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition-all"
                          >
                            Decline
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2">
                          <Link
                            to="/appointments"
                            className="px-3.5 py-1.5 text-xs font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-xl transition-all"
                          >
                            Join Suite
                          </Link>
                          <button
                            onClick={() => handleStatusChange(a._id, 'completed')}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                            title="Mark Completed"
                          >
                            <CheckCircle className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleStatusChange(a._id, 'cancelled')}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                            title="Cancel Booking"
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TherapistDashboard;
