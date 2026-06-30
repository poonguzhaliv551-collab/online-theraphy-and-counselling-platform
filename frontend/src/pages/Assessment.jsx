import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiService from '../services/api';
import { ClipboardList, AlertCircle, CheckCircle, ArrowRight, Activity } from 'lucide-react';

const Assessment = () => {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('anxiety'); // 'anxiety' or 'depression'
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Questionnaire States
  const [anxietyAnswers, setAnxietyAnswers] = useState({ q1: 0, q2: 0, q3: 0, q4: 0, q5: 0 });
  const [depressionAnswers, setDepressionAnswers] = useState({ q1: 0, q2: 0, q3: 0, q4: 0, q5: 0 });

  const anxietyQuestions = [
    { id: 'q1', text: 'Feeling nervous, anxious, or on edge?' },
    { id: 'q2', text: 'Not being able to stop or control worrying?' },
    { id: 'q3', text: 'Worrying too much about different things?' },
    { id: 'q4', text: 'Trouble relaxing or winding down?' },
    { id: 'q5', text: 'Becoming easily annoyed or irritable?' }
  ];

  const depressionQuestions = [
    { id: 'q1', text: 'Little interest or pleasure in doing things?' },
    { id: 'q2', text: 'Feeling down, depressed, or hopeless?' },
    { id: 'q3', text: 'Trouble falling/staying asleep, or sleeping too much?' },
    { id: 'q4', text: 'Feeling tired or having little energy?' },
    { id: 'q5', text: 'Poor appetite or overeating?' }
  ];

  const handleScoreChange = (type, qId, val) => {
    if (type === 'anxiety') {
      setAnxietyAnswers({ ...anxietyAnswers, [qId]: Number(val) });
    } else {
      setDepressionAnswers({ ...depressionAnswers, [qId]: Number(val) });
    }
  };

  const calculateSum = (answers) => {
    return Object.values(answers).reduce((sum, item) => sum + item, 0);
  };

  const getAnxietySeverity = (score) => {
    if (score >= 12) return { label: 'Severe', color: 'text-rose-700 bg-rose-50 border-rose-100' };
    if (score >= 7) return { label: 'Moderate', color: 'text-amber-700 bg-amber-50 border-amber-100' };
    return { label: 'Minimal/Mild', color: 'text-emerald-700 bg-emerald-50 border-emerald-100' };
  };

  const getDepressionSeverity = (score) => {
    if (score >= 12) return { label: 'Severe', color: 'text-rose-700 bg-rose-50 border-rose-100' };
    if (score >= 7) return { label: 'Moderate', color: 'text-amber-700 bg-amber-50 border-amber-100' };
    return { label: 'Minimal/Mild', color: 'text-emerald-700 bg-emerald-50 border-emerald-100' };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    const anxScore = calculateSum(anxietyAnswers);
    const depScore = calculateSum(depressionAnswers);
    // Multiply by 4/3 to approximate GAD-7/PHQ-9 scales (max score 20)
    const scaledAnx = Math.round(anxScore * 1.33);
    const scaledDep = Math.round(depScore * 1.33);

    try {
      const res = await apiService.assessments.submit({
        stressLevel: Math.round((scaledAnx + scaledDep) / 2),
        anxietyLevel: scaledAnx,
        depressionLevel: scaledDep,
        notes: `Anxiety rating: ${getAnxietySeverity(scaledAnx).label}. Depression rating: ${getDepressionSeverity(scaledDep).label}.`
      });

      if (res.data.success) {
        setSuccess('Assessment submitted successfully! Saving records...');
        setTimeout(() => {
          navigate('/');
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed.');
    } finally {
      setLoading(false);
    }
  };

  const currentQuestions = activeTab === 'anxiety' ? anxietyQuestions : depressionQuestions;
  const currentAnswers = activeTab === 'anxiety' ? anxietyAnswers : depressionAnswers;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Self Assessment screening</h1>
        <p className="text-sm text-slate-400">Answer honestly based on your feelings during the past 2 weeks.</p>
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

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('anxiety')}
          className={`flex-1 py-3 text-center text-sm font-bold border-b-2 transition-all ${
            activeTab === 'anxiety'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Anxiety Screening (GAD-7 Scale)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('depression')}
          className={`flex-1 py-3 text-center text-sm font-bold border-b-2 transition-all ${
            activeTab === 'depression'
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Depression Screening (PHQ-9 Scale)
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm space-y-6">
        <div className="space-y-4">
          {currentQuestions.map((q, idx) => (
            <div key={q.id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
              <p className="text-sm font-semibold text-slate-700">
                {idx + 1}. {q.text}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { label: 'Not at all', value: 0 },
                  { label: 'Several days', value: 1 },
                  { label: 'More than half', value: 2 },
                  { label: 'Nearly every day', value: 3 }
                ].map((option) => (
                  <label
                    key={option.value}
                    className={`flex items-center justify-center p-2 text-center text-xs font-semibold rounded-xl border cursor-pointer select-none transition-all ${
                      currentAnswers[q.id] === option.value
                        ? 'border-primary-500 bg-primary-50 text-primary-700 ring-2 ring-primary-500/10'
                        : 'border-slate-100 bg-white hover:bg-slate-50 text-slate-500'
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      value={option.value}
                      checked={currentAnswers[q.id] === option.value}
                      onChange={() => handleScoreChange(activeTab, q.id, option.value)}
                      className="sr-only"
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Dynamic Score feedback */}
        <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">Dynamic Score</h4>
            <p className="text-xl font-bold text-slate-800 mt-0.5">
              Accumulated Score:{' '}
              <span className="text-primary-600">
                {Math.round(calculateSum(currentAnswers) * 1.33)} / 20
              </span>
            </p>
          </div>
          <div className="text-right">
            <span className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${
              activeTab === 'anxiety'
                ? getAnxietySeverity(Math.round(calculateSum(currentAnswers) * 1.33)).color
                : getDepressionSeverity(Math.round(calculateSum(currentAnswers) * 1.33)).color
            }`}>
              Severity Level:{' '}
              {activeTab === 'anxiety'
                ? getAnxietySeverity(Math.round(calculateSum(currentAnswers) * 1.33)).label
                : getDepressionSeverity(Math.round(calculateSum(currentAnswers) * 1.33)).label}
            </span>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 flex items-center gap-1.5 font-bold text-xs text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all shadow-md shadow-primary-600/10"
          >
            Submit Assessment
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default Assessment;
