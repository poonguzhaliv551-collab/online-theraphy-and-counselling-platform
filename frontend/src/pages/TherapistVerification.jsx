import React, { useEffect, useState } from 'react';
import apiService from '../services/api';
import { ShieldCheck, UserCheck, UserX, AlertCircle, FileText, CheckCircle, XCircle } from 'lucide-react';

const TherapistVerification = () => {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchPending = async () => {
    setLoading(true);
    try {
      const res = await apiService.admin.getPendingTherapists();
      if (res.data.success) {
        setPending(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch verification queues.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleVerify = async (id, status) => {
    setError('');
    setSuccess('');
    try {
      const res = await apiService.admin.verifyTherapist(id, status);
      if (res.data.success) {
        setSuccess(`Therapist profile has been successfully ${status}.`);
        setPending((prev) => prev.filter((t) => t._id !== id));
        setTimeout(() => setSuccess(''), 2500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <span className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Licensing Audit Center</h1>
        <p className="text-sm text-slate-400">Verify therapeutic certifications, rates, and specialization scopes</p>
      </div>

      {error && (
        <div className="p-3 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 text-sm text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-xl">
          {success}
        </div>
      )}

      {pending.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-100 rounded-3xl shadow-sm">
          <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">All Clear!</h3>
          <p className="text-sm text-slate-400 mt-1">There are no pending therapists waiting for credential audits.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {pending.map((t) => (
            <div
              key={t._id}
              className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-4 md:space-y-0 md:flex md:items-start md:justify-between gap-6"
            >
              <div className="flex items-start gap-4">
                <img
                  src={t.userId.avatar}
                  alt={t.userId.name}
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-200"
                />
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-800">{t.userId.name}</h3>
                  <p className="text-xs font-semibold text-slate-400">{t.userId.email}</p>
                  <p className="text-xs font-semibold text-slate-400">Phone: {t.userId.phone || 'N/A'}</p>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    <span className="px-2.5 py-0.5 text-xs font-semibold text-primary-700 bg-primary-50 rounded-full">
                      Exp: {t.experience} years
                    </span>
                    <span className="px-2.5 py-0.5 text-xs font-semibold text-accent-700 bg-accent-50 rounded-full">
                      Fee: ${t.sessionFee}/hr
                    </span>
                  </div>
                </div>
              </div>

              {/* Bio & Actions */}
              <div className="md:w-1/2 flex flex-col justify-between h-full gap-4">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    Biography Statement
                  </p>
                  <p className="text-xs text-slate-600 leading-normal italic">
                    "{t.bio || 'Biography statement not yet completed.'}"
                  </p>
                </div>
                
                <div className="flex items-center gap-2 md:justify-end">
                  <button
                    onClick={() => handleVerify(t._id, 'approved')}
                    className="flex-1 md:flex-none px-4 py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all shadow-sm shadow-emerald-600/10"
                  >
                    <UserCheck className="w-4 h-4" />
                    Approve License
                  </button>
                  <button
                    onClick={() => handleVerify(t._id, 'rejected')}
                    className="flex-1 md:flex-none px-4 py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 hover:border-rose-300 rounded-xl transition-all"
                  >
                    <UserX className="w-4 h-4" />
                    Reject Profile
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TherapistVerification;
