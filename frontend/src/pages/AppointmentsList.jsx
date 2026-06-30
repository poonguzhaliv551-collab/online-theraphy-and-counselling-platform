import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { appointmentStart, appointmentSuccess, appointmentFailure, updateAppointmentStatusSuccess, updateSessionNotesSuccess } from '../redux/slices/appointmentSlice';
import apiService from '../services/api';
import { Calendar, Video, CheckSquare, XCircle, FileText, Check, Save } from 'lucide-react';

const AppointmentsList = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { appointments, loading } = useSelector((state) => state.appointments);

  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' or 'history'
  const [selectedApptForNotes, setSelectedApptForNotes] = useState(null); // appointment object
  const [sessionNotesText, setSessionNotesText] = useState('');
  const [notesSuccess, setNotesSuccess] = useState('');

  const fetchAppointments = async () => {
    dispatch(appointmentStart());
    try {
      const res = await apiService.appointments.list();
      if (res.data.success) {
        dispatch(appointmentSuccess(res.data.data));
      }
    } catch (err) {
      dispatch(appointmentFailure(err.message));
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [dispatch]);

  const handleCancel = async (id) => {
    try {
      const res = await apiService.appointments.updateStatus(id, 'cancelled');
      if (res.data.success) {
        dispatch(updateAppointmentStatusSuccess(res.data.data));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAccept = async (id) => {
    try {
      const res = await apiService.appointments.updateStatus(id, 'scheduled');
      if (res.data.success) {
        dispatch(updateAppointmentStatusSuccess(res.data.data));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDecline = async (id) => {
    try {
      const res = await apiService.appointments.updateStatus(id, 'cancelled');
      if (res.data.success) {
        dispatch(updateAppointmentStatusSuccess(res.data.data));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotesSubmit = async (e) => {
    e.preventDefault();
    if (!selectedApptForNotes) return;
    setNotesSuccess('');

    try {
      const res = await apiService.appointments.updateNotes(
        selectedApptForNotes._id,
        sessionNotesText
      );
      if (res.data.success) {
        dispatch(updateSessionNotesSuccess(res.data.data));
        setNotesSuccess('Clinical summary notes updated successfully!');
        setTimeout(() => {
          setSelectedApptForNotes(null);
          setSessionNotesText('');
          setNotesSuccess('');
        }, 1500);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filterAppointments = () => {
    if (activeTab === 'upcoming') {
      return appointments.filter((a) => a.sessionStatus === 'scheduled' || a.sessionStatus === 'pending');
    } else {
      return appointments.filter((a) => a.sessionStatus !== 'scheduled' && a.sessionStatus !== 'pending');
    }
  };

  const list = filterAppointments();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Consultation Schedule</h1>
          <p className="text-sm text-slate-400">Join virtual telemedicine suites and review consultation notes</p>
        </div>

        {/* Tab triggers */}
        <div className="flex bg-slate-100 p-1 rounded-2xl w-fit">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === 'upcoming'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Upcoming
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === 'history'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Past History
          </button>
        </div>
      </div>

      {/* Appointments List Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <span className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : list.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-100 rounded-3xl shadow-sm">
          <Calendar className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No appointments found</h3>
          <p className="text-xs text-slate-400 mt-1">There are no records in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {list.map((a) => {
            const isTherapist = user.role === 'therapist';
            const counterpart = isTherapist ? a.clientId : a.therapistId;

            return (
              <div
                key={a._id}
                className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-4 md:space-y-0 md:flex md:items-center md:justify-between gap-6"
              >
                {/* Person details */}
                <div className="flex items-center gap-4">
                  <img
                    src={counterpart.avatar}
                    alt={counterpart.name}
                    className="w-12 h-12 rounded-full object-cover border border-slate-200"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 leading-tight">{counterpart.name}</h3>
                    <p className="text-[10px] text-slate-400 font-medium capitalize mb-1">{counterpart.role}</p>
                    <p className="text-xs font-bold text-slate-700">
                      {new Date(a.appointmentDate).toLocaleDateString(undefined, {
                        dateStyle: 'medium'
                      })}{' '}
                      at <span className="text-primary-600 capitalize">{a.timeSlot}</span>
                    </p>
                  </div>
                </div>

                {/* Status or Controls */}
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  {a.sessionStatus === 'scheduled' || a.sessionStatus === 'pending' ? (
                    <>
                      {a.sessionStatus === 'scheduled' ? (
                        <>
                          <Link
                            to={`/video-session/${a.videoLink}`}
                            state={{ counterpartName: counterpart.name }}
                            className="px-4 py-2.5 flex items-center gap-1.5 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all shadow-sm shadow-primary-600/10"
                          >
                            <Video className="w-4 h-4" />
                            Join Telehealth Room
                          </Link>
                          <button
                            onClick={() => handleCancel(a._id)}
                            className="px-3.5 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 hover:border-rose-300 rounded-xl transition-all"
                          >
                            Cancel Booking
                          </button>
                        </>
                      ) : (
                        // Pending status controls
                        <div className="flex items-center gap-2">
                          {isTherapist ? (
                            <>
                              <button
                                onClick={() => handleAccept(a._id)}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => handleDecline(a._id)}
                                className="px-4 py-2 border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold rounded-xl transition-all"
                              >
                                Decline
                              </button>
                            </>
                          ) : (
                            <>
                              <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-50 text-amber-700 border border-amber-100 animate-pulse">
                                Pending Approval
                              </span>
                              <button
                                onClick={() => handleCancel(a._id)}
                                className="px-3.5 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition-all"
                              >
                                Cancel Request
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="space-y-1 md:text-right">
                      <span className={`px-2.5 py-1 text-xs font-semibold rounded-full capitalize ${
                        a.sessionStatus === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : 'bg-slate-50 text-slate-500 border border-slate-100'
                      }`}>
                        {a.sessionStatus}
                      </span>
                      {a.sessionNotes && (
                        <p className="text-xs text-slate-400 mt-1 max-w-xs italic leading-tight">
                          Notes: "{a.sessionNotes}"
                        </p>
                      )}
                      {isTherapist && (
                        <button
                          onClick={() => {
                            setSelectedApptForNotes(a);
                            setSessionNotesText(a.sessionNotes || '');
                          }}
                          className="mt-2 text-xs font-bold text-primary-600 hover:underline flex items-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Update Clinical Summary Notes
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Write Notes Popup Modal */}
      {selectedApptForNotes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 bg-white rounded-3xl shadow-xl border border-slate-100 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Add Clinical Intake Notes</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Session with {selectedApptForNotes.clientId.name}
              </p>
            </div>

            {notesSuccess && (
              <div className="p-2 text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-1">
                <Check className="w-4 h-4" />
                <span>{notesSuccess}</span>
              </div>
            )}

            <form onSubmit={handleNotesSubmit} className="space-y-4">
              <textarea
                rows={5}
                required
                value={sessionNotesText}
                onChange={(e) => setSessionNotesText(e.target.value)}
                placeholder="Write summary diagnostic logs, medical notes, or guidance summaries..."
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />

              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedApptForNotes(null);
                    setSessionNotesText('');
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 border border-slate-200 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 flex items-center gap-1.5 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  Save Notes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentsList;
