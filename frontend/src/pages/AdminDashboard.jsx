import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiService from '../services/api';
import {
  Users,
  ShieldAlert,
  Calendar,
  DollarSign,
  TrendingUp,
  Activity,
  UserCheck,
  CheckCircle,
  FileCheck
} from 'lucide-react';

const AdminDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMetrics = async () => {
      setLoading(true);
      try {
        const res = await apiService.admin.getMetrics();
        if (res.data.success) {
          setMetrics(res.data.data);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch analytics metrics.');
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <span className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 text-sm rounded-2xl max-w-xl mx-auto">
        {error}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Admin Control Panel</h1>
        <p className="text-sm text-slate-400">Monitor system integrity, financials, and therapist credentials</p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase">Clients Directory</span>
            <p className="text-2xl font-bold text-slate-800 mt-1">{metrics?.totalClients}</p>
          </div>
          <div className="p-3 bg-primary-50 text-primary-600 rounded-2xl">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase">Approved Clinicians</span>
            <p className="text-2xl font-bold text-slate-800 mt-1">{metrics?.approvedTherapists}</p>
            <p className="text-[10px] text-amber-500 font-semibold mt-0.5">{metrics?.pendingTherapists} pending audit</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase">Total Bookings</span>
            <p className="text-2xl font-bold text-slate-800 mt-1">{metrics?.totalAppointments}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{metrics?.completedAppointments} completed</p>
          </div>
          <div className="p-3 bg-accent-50 text-accent-600 rounded-2xl">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase">Gross Platform Rev</span>
            <p className="text-2xl font-bold text-slate-800 mt-1">${metrics?.totalRevenue}</p>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Graph representation using HTML/CSS */}
        <div className="lg:col-span-2 p-6 bg-white border border-slate-100 rounded-3xl shadow-sm">
          <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary-500" />
            Session Status Indicators
          </h2>
          
          <div className="space-y-4">
            {[
              { label: 'Completed sessions', count: metrics?.completedAppointments || 0, color: 'bg-emerald-500' },
              { label: 'Upcoming scheduled', count: metrics?.scheduledAppointments || 0, color: 'bg-primary-500' },
              { label: 'Cancelled sessions', count: metrics?.cancelledAppointments || 0, color: 'bg-rose-500' }
            ].map((item) => {
              const percentage = metrics?.totalAppointments
                ? Math.round((item.count / metrics.totalAppointments) * 100)
                : 0;

              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-slate-700">{item.label}</span>
                    <span className="font-bold text-slate-800">{item.count} ({percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                    <div className={`${item.color} h-full transition-all duration-500`} style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Review Navigation Panel */}
        <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-500" />
              Required Approvals
            </h2>
            <p className="text-xs text-slate-400 leading-normal">
              Clinicians waiting for license and experience approvals. You must verify credentials before slots are publicly searchable.
            </p>
            <div className="mt-4 p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Pending Therapists</span>
              <span className="px-2.5 py-1 text-xs font-extrabold text-amber-700 bg-amber-50 rounded-full border border-amber-100">
                {metrics?.pendingTherapists}
              </span>
            </div>
          </div>

          <Link
            to="/admin-verify"
            className="mt-6 w-full py-3 flex items-center justify-center gap-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all shadow-sm shadow-primary-600/10"
          >
            <FileCheck className="w-5 h-5" />
            Launch Audit Portal
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
