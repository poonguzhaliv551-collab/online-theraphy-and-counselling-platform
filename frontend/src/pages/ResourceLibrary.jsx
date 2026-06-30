import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import apiService from '../services/api';
import { BookOpen, Sparkles, Award, GraduationCap, Clock, Plus, HelpCircle } from 'lucide-react';

const ResourceLibrary = () => {
  const { user } = useSelector((state) => state.auth);

  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form states (therapists/admins)
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    type: 'article',
    category: 'General'
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formSuccess, setFormSuccess] = useState('');

  const fetchResources = async () => {
    setLoading(true);
    try {
      const res = await apiService.resources.list();
      if (res.data.success) {
        setResources(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch wellness library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setError('');
    setFormSuccess('');

    try {
      const res = await apiService.resources.create(formData);
      if (res.data.success) {
        setFormSuccess('Resource published successfully!');
        setFormData({ title: '', content: '', type: 'article', category: 'General' });
        
        // Refresh library list
        await fetchResources();
        
        setTimeout(() => {
          setShowAddForm(false);
          setFormSuccess('');
        }, 1500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish resource.');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Wellness Library</h1>
          <p className="text-sm text-slate-400">Discover articles, wellness tips, and guides curated by experts</p>
        </div>

        {(user?.role === 'therapist' || user?.role === 'admin') && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2.5 flex items-center gap-1 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all shadow-sm shadow-primary-600/10"
          >
            <Plus className="w-4 h-4" />
            Publish Resource
          </button>
        )}
      </div>

      {/* Publish Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-4"
        >
          <h3 className="font-bold text-slate-800 text-sm">Publish New Resource</h3>
          
          {formSuccess && (
            <div className="p-2.5 text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-xl">
              {formSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Resource Title</label>
              <input
                type="text"
                name="title"
                required
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Cognitive restructuring guidelines"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Category</label>
                <input
                  type="text"
                  name="category"
                  required
                  value={formData.category}
                  onChange={handleChange}
                  placeholder="e.g. Anxiety, CBT"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Media Format</label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                >
                  <option value="article">Article</option>
                  <option value="guide">Guide</option>
                  <option value="wellnessTip">Wellness Tip</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Resource Content</label>
            <textarea
              name="content"
              required
              rows={4}
              value={formData.content}
              onChange={handleChange}
              placeholder="Write the article content or self-help logs..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 border border-slate-200 rounded-xl transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-4 py-2 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all shadow-sm"
            >
              {formLoading ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </form>
      )}

      {/* Resource Listings */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <span className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 text-sm rounded-2xl">
          {error}
        </div>
      ) : resources.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-100 rounded-3xl shadow-sm">
          <BookOpen className="w-12 h-12 text-slate-250 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No resources available</h3>
          <p className="text-xs text-slate-450 mt-1">Check back later for curated items.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {resources.map((r) => (
            <div
              key={r._id}
              className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-4 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 text-[10px] font-bold text-accent-700 bg-accent-50 rounded-full border border-accent-100">
                    {r.category}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 capitalize">
                    Format: {r.type === 'wellnessTip' ? 'Tip' : r.type}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-800 leading-snug">{r.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{r.content}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-450">
                <span>By: {r.author}</span>
                <span>
                  {new Date(r.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ResourceLibrary;
