// src/components/hr/modals/CreatePollModal.jsx
// Supports Creating and Editing Workplace Polls (default Option 1 / Option 2, default 1-day duration) and Announcements

import React, { useState, useEffect } from 'react';
import { Vote, Megaphone, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';

function parseInitialPost(initialData) {
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  if (!initialData) {
    return {
      isEdit: false,
      postType: 'poll',
      title: '',
      description: '',
      options: ['Option 1', 'Option 2'],
      dateStart: today,
      dateEnd: tomorrow,
      annCategory: 'General Company News',
      priority: 'Normal',
      targetDept: 'All Departments (Company-Wide)',
    };
  }

  const rawHtml = initialData.announcement || '';
  const isPoll = initialData.name?.startsWith('POLL-') || /Options:\s*/i.test(rawHtml);

  let parsedOptions = ['Option 1', 'Option 2'];
  if (isPoll) {
    const optMatch = rawHtml.match(/Options:\s*(?:<\/strong>)?\s*([^<]+)/i);
    if (optMatch?.[1]) {
      const split = optMatch[1].split(',').map((s) => s.trim()).filter(Boolean);
      if (split.length >= 2) parsedOptions = split;
    }
  }

  const cleanDesc = rawHtml
    .replace(/<p><strong>Options:<\/strong>[^<]*<\/p>/gi, '')
    .replace(/<strong>Options:<\/strong>[^<]*/gi, '')
    .replace(/<p><strong>Category:<\/strong>[^<]*<\/p>/gi, '')
    .replace(/<p><strong>Target Department:<\/strong>[^<]*<\/p>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .trim();

  const catMatch = rawHtml.match(/Category:<\/strong>\s*([^|<]+)/i);
  const priMatch = rawHtml.match(/Priority:<\/strong>\s*([^|<]+)/i);
  const deptMatch = rawHtml.match(/Target Department:<\/strong>\s*([^<]+)/i);

  return {
    isEdit: true,
    id: initialData.id,
    postType: isPoll ? 'poll' : 'announcement',
    title: initialData.announcement_reason || '',
    description: cleanDesc,
    options: parsedOptions,
    dateStart: initialData.date_start || today,
    dateEnd: initialData.date_end || tomorrow,
    annCategory: catMatch?.[1]?.trim() || 'General Company News',
    priority: priMatch?.[1]?.trim() || 'Normal',
    targetDept: deptMatch?.[1]?.trim() || 'All Departments (Company-Wide)',
  };
}

export default function CreatePollModal({ departments = [], initialData = null, onClose, onSubmit }) {
  const init = parseInitialPost(initialData);

  // Lock background screen scroll whenever modal is mounted
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  const [postType, setPostType] = useState(init.postType);
  const [title, setTitle] = useState(init.title);
  const [description, setDescription] = useState(init.description);
  const [dateStart, setDateStart] = useState(init.dateStart);
  const [dateEnd, setDateEnd] = useState(init.dateEnd);
  const [options, setOptions] = useState(init.options);
  const [annCategory, setAnnCategory] = useState(init.annCategory);
  const [priority, setPriority] = useState(init.priority);
  const [targetDept, setTargetDept] = useState(init.targetDept);

  const addOption = () => {
    if (options.length >= 6) {
      toast.error('Maximum 6 options allowed');
      return;
    }
    setOptions([...options, `Option ${options.length + 1}`]);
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

  const handleStartDateChange = (newStart) => {
    setDateStart(newStart);
    if (!init.isEdit && newStart) {
      const startDt = new Date(newStart);
      if (!isNaN(startDt)) {
        const nextDay = new Date(startDt.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        setDateEnd(nextDay);
      }
    }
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
        id: init.id || null,
        existingName: initialData?.name || null,
        type: 'poll',
        title: title.trim(),
        description,
        options: validOptions,
        date_start: dateStart,
        date_end: dateEnd,
      });
    } else {
      onSubmit({
        id: init.id || null,
        existingName: initialData?.name || null,
        type: 'announcement',
        title: title.trim(),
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overscroll-contain animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header Ribbon */}
        <div className="p-5 bg-gradient-to-r from-[#FFF7ED] via-white to-white text-slate-900 border-b border-orange-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/80 text-slate-900 flex items-center justify-center font-bold border border-[#FED7AA]">
              {postType === 'poll' ? <Vote size={18} /> : <Megaphone size={18} />}
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                {init.isEdit
                  ? (postType === 'poll' ? 'Edit Workplace Poll' : 'Edit Announcement')
                  : (postType === 'poll' ? 'Publish Workplace Poll' : 'Broadcast Company Announcement')}
              </h3>
              <p className="text-[11px] text-slate-700">
                {postType === 'poll'
                  ? 'Default 1-day voting window for active current employees'
                  : 'Broadcast official news, updates & guidelines to active current staff'}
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
          {/* Post Type Selector (locked in edit mode to preserve Odoo prefix consistency) */}
          {!init.isEdit && (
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
                      ? 'bg-[#FFF7ED] border-[#FED7AA] ring-2 ring-orange-400 shadow-xs'
                      : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/70'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      postType === 'poll'
                        ? 'bg-[#FED7AA] text-slate-900 border border-[#FED7AA] shadow-xs'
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
                      Ask a question with customizable choices
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPostType('announcement')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                    postType === 'announcement'
                      ? 'bg-orange-50/80 border-orange-500 ring-2 ring-orange-400/30 shadow-xs'
                      : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/70'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      postType === 'announcement'
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'bg-white text-slate-500 border border-slate-200'
                    }`}
                  >
                    <Megaphone size={17} />
                  </div>
                  <div>
                    <div className={`font-black text-xs ${postType === 'announcement' ? 'text-orange-700' : 'text-slate-800'}`}>
                      Announcement
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                      Broadcast important news &amp; notices
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Conditional: Poll Fields */}
          {postType === 'poll' && (
            <div className="space-y-4 pt-1 animate-in fade-in duration-150">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Poll Question / Topic <span className="text-slate-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Which day works best for the team outing?"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#FED7AA] transition-all"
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
                  placeholder="Provide context so employees can cast informed votes..."
                  rows={2}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#FED7AA] transition-all"
                />
              </div>

              {/* Dynamic Voting Choices (Defaults to Option 1 / Option 2) */}
              <div className="p-4 rounded-2xl bg-[#EAECEE]/60 border border-[#FED7AA] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 text-xs">Voting Choices</span>
                    <p className="text-[10px] text-slate-500">Provide between 2 to 6 options</p>
                  </div>
                  <button
                    type="button"
                    onClick={addOption}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-700 bg-orange-50 hover:bg-orange-100 px-2.5 py-1 rounded-lg border border-orange-200 shadow-2xs cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>Add Choice</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {options.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-orange-50 text-orange-700 font-bold text-[10px] border border-orange-200 flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => handleOptionChange(i, e.target.value)}
                        placeholder={`Option ${i + 1}`}
                        className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl focus:border-[#FED7AA]"
                        required
                      />
                      {options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeOption(i)}
                          title="Remove choice"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-orange-50 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Voting Period (Default 1 Day Duration) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Voting Date (Start)</label>
                  <input
                    type="date"
                    value={dateStart}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Deadline <span className="text-[10px] text-orange-600 font-semibold">(Default: 1 Day)</span>
                  </label>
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
                  Announcement Headline / Topic <span className="text-slate-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Q4 Townhall & Annual Summit 2026"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-orange-500 transition-all"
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
                  Announcement Details &amp; Message <span className="text-slate-500">*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Type official circular, instructions, venue details, or guidelines..."
                  rows={4}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-orange-500 transition-all font-sans"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Publish Date</label>
                  <input
                    type="date"
                    value={dateStart}
                    onChange={(e) => handleStartDateChange(e.target.value)}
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
              className={`px-5 py-2 rounded-xl font-bold text-slate-900 border border-[#FED7AA] shadow-xs transition-all cursor-pointer ${
                postType === 'poll'
                  ? 'bg-slate-800 hover:bg-slate-900 text-white'
                  : 'bg-orange-600 hover:bg-orange-700 text-white'
              }`}
            >
              {init.isEdit
                ? 'Save Changes'
                : postType === 'poll'
                ? 'Publish Workplace Poll'
                : 'Broadcast Announcement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
