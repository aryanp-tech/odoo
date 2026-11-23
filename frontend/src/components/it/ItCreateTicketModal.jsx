// src/components/it/ItCreateTicketModal.jsx
// Modal for IT Administrator to create an IT Helpdesk Ticket

import React, { useState } from 'react';
import {
  X,
  Laptop,
  Send,
  AlertCircle,
  CheckCircle2,
  Cpu,
  Monitor,
  Wifi,
  Mail,
  Key,
  HelpCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';

const IT_CATEGORIES = [
  { id: 'Laptop Hardware & Repair Issue', label: 'Laptop Hardware & Repair', icon: Laptop },
  { id: 'External Monitor & Peripherals', label: 'External Monitor & Peripherals', icon: Monitor },
  { id: 'Software License & Tool Installation', label: 'Software License & Tool', icon: Key },
  { id: 'Office Wi-Fi & LAN Network', label: 'Office Wi-Fi & Network', icon: Wifi },
  { id: 'Google Workspace & Email Setup', label: 'Google Workspace & Email', icon: Mail },
  { id: 'General IT Support', label: 'General IT Hardware/Access', icon: HelpCircle },
];

const PRIORITIES = [
  { id: 'Low', label: 'Low', color: 'border-slate-300 text-slate-700 bg-slate-50' },
  { id: 'Medium', label: 'Medium', color: 'border-blue-300 text-blue-700 bg-blue-50' },
  { id: 'High', label: 'High', color: 'border-amber-300 text-amber-800 bg-amber-50' },
  { id: 'Urgent', label: 'Urgent', color: 'border-rose-300 text-rose-700 bg-rose-50' },
];

export default function ItCreateTicketModal({
  isOpen,
  onClose,
  onSubmitTicket,
  employees = [],
}) {
  const [employeeId, setEmployeeId] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [category, setCategory] = useState(IT_CATEGORIES[0].id);
  const [priority, setPriority] = useState('Medium');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [deviceAssetTag, setDeviceAssetTag] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleEmployeeChange = (e) => {
    const val = e.target.value;
    setEmployeeId(val);
    const emp = employees.find((em) => String(em.id) === String(val));
    if (emp) {
      setEmployeeName(emp.name);
    } else {
      setEmployeeName('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim()) {
      toast.error('Please enter a ticket subject');
      return;
    }
    if (!description.trim()) {
      toast.error('Please provide issue details');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitTicket({
        employeeId: employeeId || null,
        employeeName: employeeName || 'Employee',
        category,
        priority,
        subject: subject.trim(),
        description: description.trim(),
        deviceAssetTag: deviceAssetTag.trim(),
        department: 'IT',
      });
      toast.success('IT Support ticket successfully created');
      onClose();
    } catch (err) {
      console.error('Failed to create ticket:', err);
      toast.error('Failed to create ticket in Odoo');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full my-6 flex flex-col max-h-[92vh] overflow-hidden text-slate-900 font-sans">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#DDEBF7] via-[#D6EAF8] to-[#EAECEE] text-slate-900 p-5 sm:p-6 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white shadow-2xs flex items-center justify-center text-slate-900">
              <Laptop size={20} className="text-slate-800" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Raise IT Support Ticket
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Log a hardware, network, software, or workstation incident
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Employee Target (Optional selection) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Target Employee / Workstation User
              </label>
              {employees.length > 0 ? (
                <select
                  value={employeeId}
                  onChange={handleEmployeeChange}
                  className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
                >
                  <option value="">Select Employee (or general IT ticket)</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} {emp.job_title ? `• ${emp.job_title}` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Employee name (e.g. John Doe)"
                  value={employeeName}
                  onChange={(e) => setEmployeeName(e.target.value)}
                  className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Device / Asset Tag (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. LTL-MAC-042 / Dell XPS 15"
                value={deviceAssetTag}
                onChange={(e) => setDeviceAssetTag(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              IT Category <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {IT_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex items-center gap-2.5 ${
                      isSelected
                        ? 'border-slate-800 bg-[#D4E6F1] text-slate-900 font-bold shadow-xs'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Icon size={16} className={isSelected ? 'text-slate-900' : 'text-slate-500'} />
                    <span className="text-xs leading-tight">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Priority <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {PRIORITIES.map((p) => {
                const isSelected = priority === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    className={`py-2 text-xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : `${p.color} hover:opacity-80`
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Subject <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Broken keyboard spacebar & trackpad jitter on MacBook Pro"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400 placeholder:text-slate-400"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Issue Description &amp; Technical Symptoms <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              placeholder="Describe what occurred, any error messages, affected peripherals, or work impact..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-hidden focus:bg-white focus:border-slate-400 placeholder:text-slate-400"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-[#D4E6F1] hover:bg-[#D6EAF8] text-slate-900 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              <span>{isSubmitting ? 'Recording Ticket...' : 'Create Ticket in Odoo'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
