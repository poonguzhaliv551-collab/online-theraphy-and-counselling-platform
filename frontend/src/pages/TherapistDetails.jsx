import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiService from '../services/api';
import { Calendar, ShieldAlert, Award, Star, Landmark, ShieldCheck, ChevronLeft, CheckCircle2 } from 'lucide-react';

const TherapistDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [therapist, setTherapist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  // Calendar states
  const [selectedDayObj, setSelectedDayObj] = useState(null); // { date, dayName, formattedDate, displayDate }
  const [selectedSlot, setSelectedSlot] = useState(null); // '09:00', '10:00', etc.

  useEffect(() => {
    const fetchTherapist = async () => {
      setLoading(true);
      try {
        const res = await apiService.therapists.getById(id);
        if (res.data.success) {
          setTherapist(res.data.data);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch therapist details.');
      } finally {
        setLoading(false);
      }
    };

    fetchTherapist();
  }, [id]);

  // Helper: Get next 7 calendar dates
  const getNextSevenDays = () => {
    const dates = [];
    for (let i = 1; i <= 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      dates.push({
        date: d,
        dayName: d.toLocaleDateString('en-US', { weekday: 'long' }),
        formattedDate: d.toISOString().split('T')[0],
        displayDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      });
    }
    return dates;
  };

  const calendarDays = getNextSevenDays();

  // Find therapist availability configuration for selected day
  const getSlotsForSelectedDay = () => {
    if (!selectedDayObj || !therapist) return [];
    
    const dayConfig = therapist.availability.find(
      (a) => a.dayOfWeek.toLowerCase() === selectedDayObj.dayName.toLowerCase()
    );

    return dayConfig ? dayConfig.slots : [];
  };

  const activeSlots = getSlotsForSelectedDay();

  const handleBook = async () => {
    if (!selectedDayObj || !selectedSlot || !therapist) return;
    setBookingLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await apiService.appointments.book({
        therapistId: therapist.userId._id, // User ID of the therapist
        appointmentDate: selectedDayObj.formattedDate,
        timeSlot: selectedSlot,
        amountPaid: therapist.sessionFee
      });

      if (res.data.success) {
        setSuccess('Session booked successfully! Redirecting to appointments...');
        // Refresh availability locally
        setTherapist((prev) => {
          const updatedAvailability = prev.availability.map((day) => {
            if (day.dayOfWeek.toLowerCase() === selectedDayObj.dayName.toLowerCase()) {
              const updatedSlots = day.slots.map((slot) =>
                slot.time === selectedSlot ? { ...slot, isBooked: true } : slot
              );
              return { ...day, slots: updatedSlots };
            }
            return day;
          });
          return { ...prev, availability: updatedAvailability };
        });
        setSelectedSlot(null);

        setTimeout(() => {
          navigate('/appointments');
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete session booking.');
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <span className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error && !therapist) {
    return (
      <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 text-sm rounded-2xl max-w-xl mx-auto">
        {error}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back link */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-primary-600 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Search
      </button>

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 text-sm rounded-2xl">
          {error}
        </div>
      )}

      {therapist && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Therapist Info */}
          <div className="lg:col-span-1 p-6 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-5 h-fit">
            <div className="flex flex-col items-center text-center">
              <img
                src={therapist.userId.avatar}
                alt={therapist.userId.name}
                className="w-24 h-24 rounded-3xl object-cover border border-slate-200 mb-3"
              />
              <h2 className="text-xl font-bold text-slate-800 leading-tight">{therapist.userId.name}</h2>
              <div className="flex items-center gap-1 mt-1 text-amber-500 text-xs font-bold">
                <Star className="w-4 h-4 fill-amber-500" />
                <span>{therapist.rating.toFixed(1)} / 5.0 Rating</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3 text-sm text-slate-600">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Experience</span>
                <span className="font-bold text-slate-800">{therapist.experience} Years</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Session Rate</span>
                <span className="font-bold text-slate-800">${therapist.sessionFee}/hr</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">License Status</span>
                <span className="px-2 py-0.5 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-full border border-emerald-100">
                  Approved
                </span>
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">Specializations</h4>
              <div className="flex flex-wrap gap-1.5">
                {therapist.specialization.map((s) => (
                  <span
                    key={s}
                    className="px-2.5 py-0.5 text-xs font-semibold text-slate-600 bg-slate-100 rounded-full"
                  >
                    {s}
                  </span>
                ))}
                {therapist.specialization.length === 0 && (
                  <span className="text-xs text-slate-400 italic">General counseling</span>
                )}
              </div>
            </div>
          </div>

          {/* Booking Calendar */}
          <div className="lg:col-span-2 p-6 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Biography</h3>
              <p className="text-xs text-slate-400 leading-relaxed mt-2 italic">
                "{therapist.bio || 'This clinician has not updated their biography details yet.'}"
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-4">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary-500" />
                Select Consultation Date
              </h3>

              {/* Day horizontal selector */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {calendarDays.map((day) => (
                  <button
                    key={day.formattedDate}
                    type="button"
                    onClick={() => {
                      setSelectedDayObj(day);
                      setSelectedSlot(null);
                    }}
                    className={`flex flex-col items-center p-3 rounded-2xl border transition-all text-center min-w-[75px] ${
                      selectedDayObj?.formattedDate === day.formattedDate
                        ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-500/20'
                        : 'border-slate-100 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">{day.dayName.substring(0,3)}</span>
                    <span className="text-xs font-bold text-slate-800 mt-1">{day.displayDate}</span>
                  </button>
                ))}
              </div>

              {/* Time Slots grid */}
              {selectedDayObj ? (
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                    Available Slots for {selectedDayObj.dayName}
                  </h4>
                  {activeSlots.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">
                      Therapist is not available on {selectedDayObj.dayName}s.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-3">
                      {activeSlots.map((s) => (
                        <button
                          key={s.time}
                          type="button"
                          disabled={s.isBooked}
                          onClick={() => setSelectedSlot(s.time)}
                          className={`py-2.5 px-3 rounded-xl border text-center text-xs font-bold transition-all ${
                            s.isBooked
                              ? 'bg-slate-50 border-slate-100 text-slate-350 cursor-not-allowed line-through'
                              : selectedSlot === s.time
                              ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-500/20 text-primary-700'
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          {s.time}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Please pick a date from the calendar to check session slots availability.
                </p>
              )}
            </div>

            {/* Booking Trigger Button */}
            {selectedDayObj && selectedSlot && (
              <div className="pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
                <div className="text-xs text-slate-500">
                  Reserving <span className="font-bold text-slate-800">{selectedSlot}</span> on{' '}
                  <span className="font-bold text-slate-800">{selectedDayObj.dayName}, {selectedDayObj.displayDate}</span>
                </div>
                <button
                  onClick={handleBook}
                  disabled={bookingLoading}
                  className="px-6 py-3 font-bold text-xs text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all shadow-md shadow-primary-600/10 disabled:opacity-50"
                >
                  {bookingLoading ? 'Reserving Slot...' : `Confirm Booking & Pay $${therapist.sessionFee}`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TherapistDetails;
