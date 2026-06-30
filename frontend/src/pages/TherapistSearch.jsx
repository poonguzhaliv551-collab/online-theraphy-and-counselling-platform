import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiService from '../services/api';
import { Search, SlidersHorizontal, Award, Landmark, GraduationCap, ChevronRight, Star } from 'lucide-react';

const TherapistSearch = () => {
  const [therapists, setTherapists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter States
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [minFee, setMinFee] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [minExperience, setMinExperience] = useState('');

  const fetchTherapists = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (specialization) params.specialization = specialization;
      if (minFee) params.minFee = minFee;
      if (maxFee) params.maxFee = maxFee;
      if (minExperience) params.minExperience = minExperience;

      const res = await apiService.therapists.getAll(params);
      if (res.data.success) {
        setTherapists(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to search therapists.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTherapists();
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchTherapists();
  };

  const handleReset = () => {
    setSearch('');
    setSpecialization('');
    setMinFee('');
    setMaxFee('');
    setMinExperience('');
    // Trigger search after state resets
    setTimeout(() => fetchTherapists(), 50);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Find Your Therapist</h1>
        <p className="text-sm text-slate-400">Search approved clinical professionals and schedule private consultations</p>
      </div>

      {/* Filters Form */}
      <form onSubmit={handleFilterSubmit} className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-2 text-slate-800 font-bold text-sm">
          <SlidersHorizontal className="w-4 h-4 text-primary-500" />
          Filter Criteria
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Search Name</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Doctor name..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Specialty</label>
            <select
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            >
              <option value="">All Specialties</option>
              <option value="Anxiety">Anxiety Management</option>
              <option value="Depression">Depression Support</option>
              <option value="CBT">Cognitive Behavioral (CBT)</option>
              <option value="Mindfulness">Mindfulness Meditation</option>
              <option value="Family">Family Counseling</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Min Exp (Years)</label>
            <input
              type="number"
              value={minExperience}
              onChange={(e) => setMinExperience(e.target.value)}
              placeholder="e.g. 5"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Max Rate ($)</label>
            <input
              type="number"
              value={maxFee}
              onChange={(e) => setMaxFee(e.target.value)}
              placeholder="e.g. 150"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          <div className="flex items-end gap-2 pt-2 md:pt-0">
            <button
              type="submit"
              className="flex-1 py-2 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all shadow-sm"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="py-2 px-3 text-xs font-bold text-slate-500 hover:bg-slate-50 border border-slate-200 rounded-xl transition-all"
            >
              Reset
            </button>
          </div>
        </div>
      </form>

      {/* Grid of Results */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <span className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 text-sm rounded-2xl">
          {error}
        </div>
      ) : therapists.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-100 rounded-3xl shadow-sm">
          <SlidersHorizontal className="w-10 h-10 text-slate-200 mx-auto mb-2" />
          <h3 className="text-base font-bold text-slate-800">No Therapists Match</h3>
          <p className="text-xs text-slate-400 mt-1">Adjust filters or search parameters and try again.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {therapists.map((t) => (
            <div
              key={t._id}
              className="p-6 bg-white border border-slate-100 hover:border-slate-200 rounded-3xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-center gap-3">
                  <img
                    src={t.userId.avatar}
                    alt={t.userId.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-slate-100"
                  />
                  <div>
                    <h3 className="font-bold text-slate-800 leading-tight">{t.userId.name}</h3>
                    <div className="flex items-center gap-1 mt-0.5 text-amber-500 text-xs">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      <span className="font-bold">{t.rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>

                {/* Bio Snippet */}
                <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                  {t.bio || 'Professional licensed therapist dedicated to patient mental well-being and growth.'}
                </p>

                {/* Badges */}
                <div className="flex flex-wrap gap-1">
                  {t.specialization.slice(0, 3).map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 text-[10px] font-semibold text-slate-600 bg-slate-100 rounded-full"
                    >
                      {s}
                    </span>
                  ))}
                  {t.specialization.length === 0 && (
                    <span className="px-2 py-0.5 text-[10px] font-semibold text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-full">
                      General Counseling
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <GraduationCap className="w-4 h-4 text-slate-400" />
                    {t.experience} Years Exp
                  </span>
                  <span className="flex items-center gap-1 font-bold text-slate-800">
                    <Landmark className="w-4 h-4 text-slate-400" />
                    ${t.sessionFee}/hr
                  </span>
                </div>
              </div>

              <Link
                to={`/therapist/${t._id}`}
                className="mt-6 w-full py-2.5 bg-slate-50 hover:bg-primary-600 text-slate-700 hover:text-white rounded-2xl flex items-center justify-center gap-1.5 text-xs font-bold transition-all"
              >
                Book Consultation
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TherapistSearch;
