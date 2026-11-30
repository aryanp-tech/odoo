// src/components/hr/modals/EditAttendanceModal.jsx
import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function EditAttendanceModal({ modalData, onClose, onSave }) {
  const [checkIn, setCheckIn] = useState(modalData?.check_in || '');
  const [checkOut, setCheckOut] = useState(modalData?.check_out || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(modalData.id, checkIn, checkOut);
  };

  const empName = Array.isArray(modalData?.employee_id)
    ? modalData.employee_id[1]
    : 'Employee';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="p-5 bg-gradient-to-r from-[#FFF7ED] via-white to-white text-slate-900 border-b border-orange-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Edit Employee Attendance</h3>
            <p className="text-[11px] text-slate-700">{empName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg hover:bg-white/60 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Check-In Time</label>
            <input
              type="text"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              placeholder="YYYY-MM-DD HH:MM:SS"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800"
              required
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Check-Out Time</label>
            <input
              type="text"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              placeholder="YYYY-MM-DD HH:MM:SS (Leave blank if clocked in)"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white border border-orange-600 font-bold cursor-pointer transition-colors shadow-xs"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
