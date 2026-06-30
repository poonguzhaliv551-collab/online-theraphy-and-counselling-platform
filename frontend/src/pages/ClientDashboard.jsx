import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { appointmentStart, appointmentSuccess, appointmentFailure } from '../redux/slices/appointmentSlice';
import apiService from '../services/api';
import {
  Calendar,
  MessageSquare,
  ClipboardCheck,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Smile,
  Frown,
  Meh,
  Activity,
  Heart
} from 'lucide-react';

const ClientDashboard = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { appointments, loading } = useSelector((state) => state.appointments);

  const [assessments, setAssessments] = useState([]);
  const [mood, setMood] = useState('');
  const [moodNotes, setMoodNotes] = useState('');
  const [moodSaved, setMoodSaved] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      dispatch(appointmentStart());
      try {
        const apptRes = await apiService.appointments.list();
        if (apptRes.data.success) {
          dispatch(appointmentSuccess(apptRes.data.data));
        }

        const assessRes = await apiService.assessments.getHistory();
        if (assessRes.data.success) {
          setAssessments(assessRes.data.data);
        }
      } catch (err) {
        dispatch(appointmentFailure(err.message));
      }
    };

    fetchDashboardData();
  }, [dispatch]);

  const handleMoodSubmit = async (e) => {
    e.preventDefault();
    if (!mood) return;

    try {
      // Map mood to basic stress/anxiety scores as a mock assessment log
      let stress = 5, anxiety = 5;
      if (mood === 'sad') { stress = 12; anxiety = 10; }
      if (mood === 'stressed') { stress = 18; anxiety = 15; }
      if (mood === 'happy') { stress = 2; anxiety = 2; }
      
      const res = await apiService.assessments.submit({
        stressLevel: stress,
        anxietyLevel: anxiety,
        depressionLevel: stress - 1 > 0 ? stress - 1 : 0,
        notes: `Mood Check-in: I feel ${mood}. Notes: ${moodNotes}`
      });

      if (res.data.success) {
        setMoodSaved(true);
        // Refresh assessment history list
        const assessRes = await apiService.assessments.getHistory();
        if (assessRes.data.success) {
          setAssessments(assessRes.data.data);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getUpcomingSessions = () => {
    return appointments.filter(
      (a) => (a.sessionStatus === 'scheduled' || a.sessionStatus === 'pending') && new Date(a.appointmentDate) >= new Date().setHours(0,0,0,0)
    );
  };

  const upcoming = getUpcomingSessions();

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Welcome Banner */}
      <div className="p-6 md:p-8 bg-gradient-to-r from-primary-600 to-accent-600 rounded-3xl text-white shadow-lg shadow-primary-600/10">
        <div className="max-w-xl space-y-2">
          <span className="px-3 py-1 text-xs font-semibold bg-white/20 rounded-full">Client Workspace</span>
          <h1 className="text-3xl font-extrabold tracking-tight">How are you feeling today, {user?.name}?</h1>
          <p className="text-primary-100 text-sm">
            Take a moment to check in. SereneMind connects you with specialists to support your path.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Mood Check & Actions */}
        <div className="lg:col-span-2 space-y-8">
          {/* Mood Check-in Form */}
          <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Heart className="w-5 h-5 text-accent-500" />
              Daily Mood Check-in
            </h2>
            {moodSaved ? (
              <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm rounded-2xl">
                Thank you for checking in! Your mood diary has been updated.
              </div>
            ) : (
              <form onSubmit={handleMoodSubmit} className="space-y-4">
                <div className="flex justify-around gap-2">
                  {[
                    { label: 'Happy', emoji: '😀', val: 'happy', color: 'hover:bg-emerald-50 text-emerald-600' },
                    { label: 'Good', emoji: '😊', val: 'good', color: 'hover:bg-sky-50 text-sky-600' },
                    { label: 'Meh', emoji: '😐', val: 'meh', color: 'hover:bg-slate-50 text-slate-500' },
                    { label: 'Sad', emoji: '😔', val: 'sad', color: 'hover:bg-amber-50 text-amber-600' },
                    { label: 'Stressed', emoji: '😠', val: 'stressed', color: 'hover:bg-rose-50 text-rose-600' }
                  ].map((m) => (
                    <button
                      key={m.val}
                      type="button"
                      onClick={() => setMood(m.val)}
                      className={`flex flex-col items-center p-3 rounded-2xl border transition-all ${
                        mood === m.val
                          ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-500/20'
                          : 'border-slate-100 bg-white ' + m.color
                      }`}
                    >
                      <span className="text-2xl mb-1">{m.emoji}</span>
                      <span className="text-xs font-semibold">{m.label}</span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Any specific details? (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={moodNotes}
                    onChange={(e) => setMoodNotes(e.target.value)}
                    placeholder="Reflections on sleep quality, work stress, etc."
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!mood}
                  className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-sm font-semibold text-white rounded-2xl shadow-sm transition-all"
                >
                  Save Log Entry
                </button>
              </form>
            )}
          </div>

          {/* Quick Actions Panel */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link
              to="/search"
              className="p-5 flex items-center justify-between bg-white border border-slate-100 hover:border-primary-500 rounded-3xl shadow-sm transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary-50 rounded-2xl text-primary-600">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">Book Session</h3>
                  <p className="text-xs text-slate-400">Consult with specialists</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-primary-500 group-hover:translate-x-1 transition-all" />
            </Link>

            <Link
              to="/assessments"
              className="p-5 flex items-center justify-between bg-white border border-slate-100 hover:border-accent-500 rounded-3xl shadow-sm transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-accent-50 rounded-2xl text-accent-600">
                  <ClipboardCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">Stress Test</h3>
                  <p className="text-xs text-slate-400">Complete clinical screenings</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-accent-500 group-hover:translate-x-1 transition-all" />
            </Link>
          </div>

          {/* Self-Screening History Trends */}
          <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary-500" />
              Mental Health Trackers
            </h2>
            {assessments.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">
                No screenings recorded. Complete a self-assessment to view progress maps.
              </p>
            ) : (
              <div className="space-y-4">
                {assessments.slice(0, 3).map((a) => (
                  <div key={a._id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-700">
                        GAD-7 Anxiety Score: <span className="text-primary-600">{a.anxietyLevel}/21</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {new Date(a.createdAt).toLocaleDateString(undefined, {
                          dateStyle: 'medium'
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                        a.anxietyLevel >= 15
                          ? 'bg-rose-50 text-rose-700'
                          : a.anxietyLevel >= 10
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}>
                        {a.anxietyLevel >= 15 ? 'Severe' : a.anxietyLevel >= 10 ? 'Moderate' : 'Mild'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Upcoming Sessions */}
        <div className="space-y-8">
          <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm h-full flex flex-col">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-500" />
              Upcoming Sessions
            </h2>
            
            {loading ? (
              <div className="flex-1 flex items-center justify-center py-10">
                <span className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : upcoming.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                <Calendar className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-slate-500">No scheduled sessions</p>
                <p className="text-xs text-slate-400 max-w-[200px] mt-1">
                  Book a consultation slot to talk with certified professionals.
                </p>
                <Link
                  to="/search"
                  className="mt-4 px-4 py-2 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all"
                >
                  Find Therapists
                </Link>
              </div>
            ) : (
              <div className="space-y-4 flex-1">
                {upcoming.slice(0, 4).map((a) => (
                  <div
                    key={a._id}
                    className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={a.therapistId.avatar}
                        alt={a.therapistId.name}
                        className="w-10 h-10 rounded-full object-cover border border-slate-200"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-slate-800 truncate">{a.therapistId.name}</h4>
                          {a.sessionStatus === 'pending' && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold text-amber-700 bg-amber-50 rounded-full border border-amber-100">
                              Pending
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 capitalize">{a.timeSlot} Slot</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200/60">
                      <span>
                        {new Date(a.appointmentDate).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                      {a.sessionStatus === 'scheduled' ? (
                        <Link
                          to="/appointments"
                          className="font-bold text-primary-600 hover:underline"
                        >
                          Join Room
                        </Link>
                      ) : (
                        <span className="font-semibold text-slate-400 text-[10px]">
                          Awaiting approval
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
