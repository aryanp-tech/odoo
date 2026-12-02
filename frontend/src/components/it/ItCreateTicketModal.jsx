// src/components/it/ItCreateTicketModal.jsx
// Modal for IT Administrator to create an IT Helpdesk Ticket

import React, { useState, useMemo } from 'react';
import { X, Laptop, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { getCurrentEmployees } from '../../services/employeeService';

const PRIORITIES = [
  { id: 'Low', label: 'Low', color: 'border-slate-200 text-slate-700 bg-slate-50' },
  { id: 'Medium', label: 'Medium', color: 'border-orange-200 text-orange-700 bg-orange-50' },
  { id: 'High', label: 'High', color: 'border-orange-300 text-orange-800 bg-orange-50' },
  { id: 'Urgent', label: 'Urgent', color: 'border-slate-300 text-slate-800 bg-slate-100' },
];

export default function ItCreateTicketModal({
  isOpen,
  onClose,
  onSubmitTicket,
  employees = [],
  itOfficers = [],
}) {
  const employeeOptions = useMemo(() => {
    if (Array.isArray(employees) && employees.length > 0) return employees;
    return getCurrentEmployees();
  }, [employees]);

  const [employeeId, setEmployeeId] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [deviceAssetTag, setDeviceAssetTag] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleEmployeeChange = (e) => {
    const val = e.target.value;
    setEmployeeId(val);
    const emp = employeeOptions.find((em) => String(em.id) === String(val));
    if (emp) {
      setEmployeeName(emp.name);
    } else {
      setEmployeeName('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!employeeId) {
      toast.error('Please select an employee');
      return;
    }
    if (!category.trim()) {
      toast.error('Please enter a ticket category');
      return;
    }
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
        assignedTo: assignedTo || '',
        category: category.trim(),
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
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full my-4 flex flex-col max-h-[90vh] overflow-hidden text-slate-900 font-sans">
        {/* Header */}
        <div className="bg-[#F8FAFC] text-slate-900 p-5 sm:p-6 flex items-center justify-between border-b border-orange-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 shadow-2xs flex items-center justify-center text-[#F28C28]">
              <Laptop size={20} />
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
            className="w-8 h-8 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4.5">
          {/* Row 1: Employee Dropdown & Assigned IT Officer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                On Behalf of Employee *
              </label>
              <select
                required
                value={employeeId}
                onChange={handleEmployeeChange}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-400"
              >
                <option value="">Select Employee</option>
                {employeeOptions.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} {emp.job_title ? `• ${emp.job_title}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Assign to IT Officer
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-400"
              >
                <option value="">Unassigned (IT Queue)</option>
                {itOfficers.map((off) => (
                  <option key={off.id || off.name} value={off.name}>
                    {off.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Custom Category Input & Device / Asset Tag */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                IT Category *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Laptop Hardware, Office Wi-Fi, Software License..."
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-400 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Device / Asset Tag (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. LTL-MAC-042"
                value={deviceAssetTag}
                onChange={(e) => setDeviceAssetTag(e.target.value)}
                className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-400 placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Priority <span className="text-slate-500">*</span>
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
              Subject <span className="text-slate-500">*</span>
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
              Issue Description &amp; Technical Symptoms <span className="text-slate-500">*</span>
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
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-orange-600 hover:bg-orange-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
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
