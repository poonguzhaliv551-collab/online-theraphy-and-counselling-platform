import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfileSuccess } from '../redux/slices/authSlice';
import apiService from '../services/api';
import { Save, ClipboardCheck, Clock, Award, Landmark, User, ShieldCheck } from 'lucide-react';

const ProfileManagement = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saveLoading, setSaveLoading] = useState(false);

  // Form Fields
  const [bio, setBio] = useState('');
  const [experience, setExperience] = useState('');
  const [sessionFee, setSessionFee] = useState('');
  const [phone, setPhone] = useState('');
  const [specializations, setSpecializations] = useState([]);
  
  // Availability grid state
  const [availability, setAvailability] = useState([]);

  const specialtyOptions = [
    'Anxiety Support',
    'Depression Management',
    'Cognitive Behavioral Therapy (CBT)',
    'Stress Regulation',
    'Relationship Counseling',
    'Family Therapy'
  ];

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const standardTimeSlots = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00'];

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const res = await apiService.therapists.getMyProfile();
        if (res.data.success) {
          const profile = res.data.data;
          setBio(profile.bio || '');
          setExperience(profile.experience || 0);
          setSessionFee(profile.sessionFee || 0);
          setSpecializations(profile.specialization || []);
          setAvailability(profile.availability || []);
          setPhone(profile.userId.phone || '');
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch therapist details.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleSpecialtyToggle = (spec) => {
    if (specializations.includes(spec)) {
      setSpecializations(specializations.filter((s) => s !== spec));
    } else {
      setSpecializations([...specializations, spec]);
    }
  };

  // Availability toggle helper
  const handleSlotToggle = (dayName, timeStr) => {
    setAvailability((prev) => {
      // Check if day configuration already exists
      const dayIndex = prev.findIndex((d) => d.dayOfWeek.toLowerCase() === dayName.toLowerCase());

      if (dayIndex !== -1) {
        const dayConfig = prev[dayIndex];
        const slotIndex = dayConfig.slots.findIndex((s) => s.time === timeStr);

        let newSlots = [...dayConfig.slots];
        if (slotIndex !== -1) {
          // Remove slot
          newSlots = newSlots.filter((s) => s.time !== timeStr);
        } else {
          // Add slot
          newSlots.push({ time: timeStr, isBooked: false });
        }

        // Sort slots by time
        newSlots.sort((a, b) => a.time.localeCompare(b.time));

        const updated = [...prev];
        if (newSlots.length === 0) {
          // If no slots left, remove day configuration completely
          return updated.filter((d) => d.dayOfWeek.toLowerCase() !== dayName.toLowerCase());
        } else {
          updated[dayIndex] = { ...dayConfig, slots: newSlots };
          return updated;
        }
      } else {
        // Create new day configuration
        return [...prev, { dayOfWeek: dayName, slots: [{ time: timeStr, isBooked: false }] }];
      }
    });
  };

  const isSlotChecked = (dayName, timeStr) => {
    const dayConfig = availability.find((d) => d.dayOfWeek.toLowerCase() === dayName.toLowerCase());
    if (!dayConfig) return false;
    return dayConfig.slots.some((s) => s.time === timeStr);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await apiService.therapists.updateProfile({
        bio,
        experience,
        sessionFee,
        specialization: specializations,
        phone
      });

      const resAvail = await apiService.therapists.updateAvailability({
        availability
      });

      if (res.data.success && resAvail.data.success) {
        setSuccess('Profile and slot scheduler updated successfully!');
        dispatch(updateProfileSuccess({ phone }));
        
        setTimeout(() => setSuccess(''), 2500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save changes.');
    } finally {
      setSaveLoading(false);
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
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Profile & Credentials Editor</h1>
        <p className="text-sm text-slate-400">Configure your fees, medical bio, specializations, and schedule availability</p>
      </div>

      {success && (
        <div className="p-3 text-sm text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-xl">
          {success}
        </div>
      )}

      {error && (
        <div className="p-3 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl">
          {error}
        </div>
      )}

      <form onSubmit={handleProfileSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main profile inputs */}
          <div className="lg:col-span-2 space-y-6">
            <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-4">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-primary-500" />
                Intake Bio & Hourly Rate
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Contact Phone</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 123-4567"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Session Fee ($/hr)</label>
                  <input
                    type="number"
                    required
                    value={sessionFee}
                    onChange={(e) => setSessionFee(e.target.value)}
                    placeholder="e.g. 120"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1 col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Years of experience</label>
                  <input
                    type="number"
                    required
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    placeholder="e.g. 8"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Intake Bio Statement</label>
                <textarea
                  required
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Introduce yourself to prospective clients, your clinical focus, and philosophies..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>
            </div>

            {/* Specialization Checkbox Selector */}
            <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-4">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Award className="w-4 h-4 text-primary-500" />
                Clinical Specialization tags
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {specialtyOptions.map((spec) => (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => handleSpecialtyToggle(spec)}
                    className={`p-3 text-left rounded-2xl border text-xs font-semibold select-none cursor-pointer transition-all ${
                      specializations.includes(spec)
                        ? 'border-primary-500 bg-primary-50 text-primary-700 font-bold'
                        : 'border-slate-100 bg-white hover:bg-slate-50 text-slate-500'
                    }`}
                  >
                    {spec}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Availability grid sidebar */}
          <div className="lg:col-span-1 p-6 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-4 h-fit">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary-500" />
              Availability Scheduler
            </h3>
            <p className="text-[10px] text-slate-450 leading-normal">
              Select standard slot timings you are active for appointments on each weekday.
            </p>

            <div className="space-y-4 max-h-[30rem] overflow-y-auto pr-1">
              {daysOfWeek.map((day) => (
                <div key={day} className="space-y-1.5 p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                  <h4 className="text-[10px] font-bold text-slate-600 uppercase">{day}</h4>
                  <div className="flex flex-wrap gap-1">
                    {standardTimeSlots.map((time) => {
                      const checked = isSlotChecked(day, time);
                      return (
                        <button
                          key={time}
                          type="button"
                          onClick={() => handleSlotToggle(day, time)}
                          className={`px-2 py-1 text-[10px] font-bold rounded-lg border transition-all ${
                            checked
                              ? 'border-primary-500 bg-primary-600 text-white font-bold'
                              : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-600'
                          }`}
                        >
                          {time}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saveLoading}
            className="px-6 py-3 flex items-center gap-1.5 font-bold text-xs text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all shadow-md shadow-primary-600/10"
          >
            <Save className="w-4 h-4" />
            {saveLoading ? 'Saving Changes...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfileManagement;
