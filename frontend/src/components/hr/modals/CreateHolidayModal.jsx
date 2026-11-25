// src/components/hr/modals/CreateHolidayModal.jsx
// Enterprise Company Holiday & Permanent Leave Provisioning Modal for HR Operations

import React, { useState } from 'react';
import { X, Calendar, Sparkles, Plus, Award, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { addCompanyHoliday } from '../../../services/employeeService';

const HOLIDAY_PRESETS = [
  { name: 'Diwali (Deepavali)', category: 'Festival Holiday', desc: 'Festival of Lights - Grand corporate festival holiday' },
  { name: 'Dussehra (Vijayadashami)', category: 'Festival Holiday', desc: 'Celebration of victory of good over evil' },
  { name: "New Year's Day", category: 'Public Holiday', desc: 'Annual corporate New Year holiday' },
  { name: 'Govardhan Puja / New Year (Gujarati)', category: 'Festival Holiday', desc: 'Traditional Gujarati New Year & Bestu Varas holiday' },
  { name: 'Republic Day', category: 'National Holiday', desc: 'National holiday in honor of the Constitution of India' },
  { name: 'Holi (Festival of Colors)', category: 'Festival Holiday', desc: 'Spring festival celebration' },
  { name: 'Independence Day', category: 'National Holiday', desc: 'Celebration of Indian Independence' },
  { name: 'Gandhi Jayanti', category: 'National Holiday', desc: 'National holiday commemorating Mahatma Gandhi' },
  { name: 'Christmas Day', category: 'Public Holiday', desc: 'Christmas corporate year-end holiday' },
];

export default function CreateHolidayModal({ isOpen, onClose, onSuccess, initialYear = '2026' }) {
  const [name, setName] = useState('');
  const [date, setDate] = useState(`${initialYear}-11-08`);
  const [category, setCategory] = useState('Festival Holiday');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSelectPreset = (preset) => {
    setName(preset.name);
    setCategory(preset.category);
    setDescription(preset.desc);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter a holiday name');
      return;
    }
    if (!date) {
      toast.error('Please select a holiday date');
      return;
    }

    setIsSubmitting(true);
    try {
      addCompanyHoliday({
        name,
        date,
        category,
        description,
      });

      toast.success(`Holiday "${name}" created and reflected on all employee calendars!`);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Failed to create company holiday:', err);
      toast.error('Failed to save company holiday');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full my-6 flex flex-col overflow-hidden text-slate-900 font-sans">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#D5F5E3] to-[#D6EAF8] text-slate-900 border-b border-slate-200/80 p-5 sm:p-6 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/90 text-emerald-800 flex items-center justify-center font-bold shadow-2xs shrink-0">
              <Calendar size={22} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Add Company Holiday / Permanent Leave
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Reflects instantly across all company employee calendars
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-black/5 hover:bg-black/10 text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto max-h-[80vh]">
          {/* Quick Presets */}
          <div>
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
              <Sparkles size={12} className="text-amber-500" />
              <span>Quick Presets:</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {HOLIDAY_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    name === p.name
                      ? 'bg-slate-900 text-white font-bold shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Holiday Name */}
          <div>
            <label className="text-xs font-bold text-slate-800 block mb-1">
              Holiday Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Diwali (Deepavali), Dussehra, New Year"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-hidden"
            />
          </div>

          {/* Date & Category Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Holiday Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-slate-900 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-slate-900 focus:outline-hidden"
              >
                <option value="Festival Holiday">Festival Holiday</option>
                <option value="National Holiday">National Holiday</option>
                <option value="Public Holiday">Public Holiday</option>
                <option value="Company Mandatory Off">Company Mandatory Off</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-bold text-slate-800 block mb-1">
              Description / Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Festival of Lights - Mandatory paid corporate holiday"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-hidden resize-none"
            />
          </div>

          {/* Notice info */}
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-2.5 text-emerald-950">
            <Award size={15} className="text-emerald-700 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              Permanent leaves automatically appear highlighted with their title on all employee calendars as non-working paid corporate holidays.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <Plus size={14} />
              <span>{isSubmitting ? 'Saving...' : 'Add Company Holiday'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
