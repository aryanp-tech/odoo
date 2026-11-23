// src/components/hr/modals/CreatePollModal.jsx
import React, { useState } from 'react';
import { Vote, Megaphone, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CreatePollModal({ departments, onClose, onSubmit }) {
  const [postType, setPostType] = useState('poll'); // 'poll' | 'announcement'

  // Common fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const today = new Date().toISOString().split('T')[0];
  const [dateStart, setDateStart] = useState(today);
  const [dateEnd, setDateEnd] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  // Poll-specific fields (Clean A/B, no category)
  const [options, setOptions] = useState(['Yes', 'No']);

  // Announcement-specific fields
  const [annCategory, setAnnCategory] = useState('General Company News');
  const [priority, setPriority] = useState('Normal');
  const [targetDept, setTargetDept] = useState('All Departments (Company-Wide)');

  const addOption = () => {
    if (options.length >= 6) {
      toast.error('Maximum 6 options allowed');
      return;
    }
    setOptions([...options, '']);
  };

  const removeOption = (idx) => {
    if (options.length <= 2) {
      toast.error('A poll must have at least 2 options');
      return;
    }
    setOptions(options.filter((_, i) => i !== idx));
  };

  const handleOptionChange = (idx, val) => {
    const updated = [...options];
    updated[idx] = val;
    setOptions(updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error(postType === 'poll' ? 'Please enter a poll title' : 'Please enter an announcement headline');
      return;
    }

    if (postType === 'poll') {
      const validOptions = options.map((o) => o.trim()).filter(Boolean);
      if (validOptions.length < 2) {
        toast.error('Please provide at least 2 voting options');
        return;
      }
      onSubmit({
        type: 'poll',
        title,
        description,
        options: validOptions,
        date_start: dateStart,
        date_end: dateEnd,
      });
    } else {
      onSubmit({
        type: 'announcement',
        title,
        category: annCategory,
        priority,
        target_dept: targetDept,
        description,
        date_start: dateStart,
        date_end: dateEnd,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header Ribbon */}
        <div className="p-5 bg-[#DDEBF7] text-slate-900 border-b border-[#D6EAF8] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/80 text-slate-900 flex items-center justify-center font-bold border border-[#D4E6F1]">
              {postType === 'poll' ? <Vote size={18} /> : <Megaphone size={18} />}
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                {postType === 'poll' ? 'Publish Workplace Poll' : 'Broadcast Company Announcement'}
              </h3>
              <p className="text-[11px] text-slate-700">
                {postType === 'poll'
                  ? 'Gather feedback & votes from employees across Latitude'
                  : 'Broadcast official news, updates & guidelines company-wide'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl hover:bg-white/60 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs overflow-y-auto">
          {/* Post Type Selector */}
          <div>
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-2">
              Select Post Type
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPostType('poll')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  postType === 'poll'
                    ? 'bg-[#EBF5FB] border-[#D4E6F1] ring-2 ring-sky-400 shadow-xs'
                    : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/70'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    postType === 'poll'
                      ? 'bg-[#D4E6F1] text-slate-900 border border-[#D4E6F1] shadow-xs'
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  <Vote size={17} />
                </div>
                <div>
                  <div className={`font-black text-xs ${postType === 'poll' ? 'text-slate-900' : 'text-slate-800'}`}>
                    Company Poll
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                    Ask a question with multiple voting choices
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPostType('announcement')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  postType === 'announcement'
                    ? 'bg-indigo-50/80 border-indigo-600 ring-2 ring-indigo-400/30 shadow-xs'
                    : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/70'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    postType === 'announcement'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  <Megaphone size={17} />
                </div>
                <div>
                  <div className={`font-black text-xs ${postType === 'announcement' ? 'text-indigo-700' : 'text-slate-800'}`}>
                    Announcement
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                    Broadcast important news, circulars & notices
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Conditional: Poll Fields */}
          {postType === 'poll' && (
            <div className="space-y-4 pt-1 animate-in fade-in duration-150">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Poll Question / Topic <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Which technical track should lead our Q4 Hackathon?"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#D4E6F1] transition-all"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Question Description / Context
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide context and explain the options so employees can cast informed votes..."
                  rows={2}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#D4E6F1] transition-all"
                />
              </div>

              {/* Dynamic Voting Choices */}
              <div className="p-4 rounded-2xl bg-[#EAECEE]/60 border border-[#D4E6F1] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 text-xs">Voting Choices</span>
                    <p className="text-[10px] text-slate-500">Provide between 2 to 6 choices</p>
                  </div>
                  <button
                    type="button"
                    onClick={addOption}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-900 bg-[#DDEBF7] hover:bg-[#D4E6F1] px-2.5 py-1 rounded-lg border border-[#D4E6F1] shadow-2xs cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>Add Choice</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {options.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-[#DDEBF7] text-slate-900 font-bold text-[10px] border border-[#D4E6F1] flex items-center justify-center shrink-0">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => handleOptionChange(i, e.target.value)}
                        placeholder={`Option ${String.fromCharCode(65 + i)} text`}
                        className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl focus:border-[#D4E6F1]"
                        required
                      />
                      {options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeOption(i)}
                          title="Remove choice"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Voting Period */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Voting Starts</label>
                  <input
                    type="date"
                    value={dateStart}
                    onChange={(e) => setDateStart(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Voting Deadline</label>
                  <input
                    type="date"
                    value={dateEnd}
                    onChange={(e) => setDateEnd(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* Conditional: Announcement Fields */}
          {postType === 'announcement' && (
            <div className="space-y-4 pt-1 animate-in fade-in duration-150">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Announcement Headline / Topic <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Q4 Townhall & Annual Engineering Summit 2026"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Category</label>
                  <select
                    value={annCategory}
                    onChange={(e) => setAnnCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  >
                    <option value="General Company News">General Company News</option>
                    <option value="Policy & HR Guidelines">Policy &amp; HR Guidelines</option>
                    <option value="Security & Compliance">Security &amp; Compliance</option>
                    <option value="Townhall & Leadership">Townhall &amp; Leadership</option>
                    <option value="Culture & Celebrations">Culture &amp; Celebrations</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Priority Level</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Important">Important</option>
                    <option value="High (Urgent)">High (Urgent)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Department</label>
                <select
                  value={targetDept}
                  onChange={(e) => setTargetDept(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                >
                  <option value="All Departments (Company-Wide)">All Departments (Company-Wide)</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Announcement Details &amp; Message <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Type official circular, instructions, venue details, or operational guidelines..."
                  rows={4}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-600 transition-all font-sans"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Publish Date</label>
                  <input
                    type="date"
                    value={dateStart}
                    onChange={(e) => setDateStart(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Expiry / Valid Until</label>
                  <input
                    type="date"
                    value={dateEnd}
                    onChange={(e) => setDateEnd(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Modal Actions */}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl font-bold text-slate-900 border border-[#D4E6F1] shadow-xs transition-all cursor-pointer ${
                postType === 'poll'
                  ? 'bg-[#D4E6F1] hover:bg-[#D6EAF8]'
                  : 'bg-[#DDEBF7] hover:bg-[#D4E6F1]'
              }`}
            >
              {postType === 'poll' ? 'Publish Workplace Poll' : 'Broadcast Announcement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
