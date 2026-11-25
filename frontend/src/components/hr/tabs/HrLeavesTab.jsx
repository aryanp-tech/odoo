// src/components/hr/tabs/HrLeavesTab.jsx
// Comprehensive Leave Approvals & Company Yearly Permanent Holidays Management

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Calendar,
  Plus,
  Trash2,
  Sparkles,
  Award,
  Filter,
  CalendarDays,
  ListFilter,
  Info,
} from 'lucide-react';
import toast from 'react-hot-toast';
import CreateHolidayModal from '../modals/CreateHolidayModal';
import {
  getCompanyHolidays,
  deleteCompanyHoliday,
} from '../../../services/employeeService';

export default function HrLeavesTab({
  leaves = [],
  leaveStatusFilter,
  setLeaveStatusFilter,
  onApprove,
  onReject,
}) {
  // Sub-tab: 'requests' (Employee requests) or 'holidays' (Permanent company leaves)
  const [subTab, setSubTab] = useState('requests');
  const [holidayYear, setHolidayYear] = useState('2026');
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
  const [holidays, setHolidays] = useState(() => getCompanyHolidays('2026'));

  // Sync holidays whenever year changes or 'company_holidays_updated' custom event fires
  const refreshHolidays = () => {
    setHolidays(getCompanyHolidays(holidayYear));
  };

  useEffect(() => {
    refreshHolidays();
    const handleUpdate = () => refreshHolidays();
    window.addEventListener('company_holidays_updated', handleUpdate);
    return () => window.removeEventListener('company_holidays_updated', handleUpdate);
  }, [holidayYear]);

  // Handle delete company holiday
  const handleDeleteHoliday = (id, holidayName) => {
    if (window.confirm(`Are you sure you want to remove "${holidayName}" from the permanent holiday schedule?`)) {
      deleteCompanyHoliday(id);
      refreshHolidays();
      toast.success(`Removed "${holidayName}". Employee calendars updated!`);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* 1. Master Tab Switcher: Leave Requests vs Yearly Company Holidays */}
      <div className="bg-[#DDEBF7] rounded-2xl border border-[#BDD7EE] p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              subTab === 'requests'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white/90 text-slate-800 hover:text-black border border-slate-200/80 hover:bg-white'
            }`}
          >
            <ListFilter size={14} />
            <span>Employee Leave Requests</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                subTab === 'requests' ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-800'
              }`}
            >
              {leaves.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('holidays')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              subTab === 'holidays'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white/90 text-slate-800 hover:text-black border border-slate-200/80 hover:bg-white'
            }`}
          >
            <CalendarDays size={14} />
            <span>Yearly Permanent Leaves &amp; Holidays</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                subTab === 'holidays' ? 'bg-white text-emerald-900' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {holidays.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {subTab === 'holidays' ? (
            <button
              type="button"
              onClick={() => setIsHolidayModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus size={14} />
              <span>+ Add Permanent Leave / Holiday</span>
            </button>
          ) : (
            <span className="text-xs font-bold text-slate-600">
              Real-time Odoo hr.leave integration
            </span>
          )}
        </div>
      </div>

      {/* SUB-VIEW 1: EMPLOYEE LEAVE REQUESTS */}
      {subTab === 'requests' && (
        <div className="space-y-4">
          {/* Status Filter Pills */}
          <div className="bg-white/90 rounded-2xl border border-slate-200 p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setLeaveStatusFilter('confirm')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  leaveStatusFilter === 'confirm'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-800 hover:text-black border border-slate-200/80'
                }`}
              >
                Pending Approvals ({leaves.filter((l) => l.state === 'confirm').length})
              </button>

              <button
                type="button"
                onClick={() => setLeaveStatusFilter('validate')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  leaveStatusFilter === 'validate'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-800 hover:text-black border border-slate-200/80'
                }`}
              >
                Approved ({leaves.filter((l) => l.state === 'validate' || l.state === 'validate1').length})
              </button>

              <button
                type="button"
                onClick={() => setLeaveStatusFilter('refuse')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  leaveStatusFilter === 'refuse'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-800 hover:text-black border border-slate-200/80'
                }`}
              >
                Refused ({leaves.filter((l) => l.state === 'refuse').length})
              </button>

              <button
                type="button"
                onClick={() => setLeaveStatusFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  leaveStatusFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-800 hover:text-black border border-slate-200/80'
                }`}
              >
                All Requests ({leaves.length})
              </button>
            </div>

            <span className="text-xs text-slate-500 font-medium">
              Showing filtered requests
            </span>
          </div>

          {/* Leave Requests Cards / Grid with distinct, meaningful background colors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {leaves
              .filter((l) => {
                if (leaveStatusFilter === 'confirm') return l.state === 'confirm';
                if (leaveStatusFilter === 'validate') return l.state === 'validate' || l.state === 'validate1';
                if (leaveStatusFilter === 'refuse') return l.state === 'refuse';
                return true;
              })
              .map((leave) => {
                const empName = Array.isArray(leave.employee_id) ? leave.employee_id[1] : 'Employee';
                const leaveType = Array.isArray(leave.holiday_status_id) ? leave.holiday_status_id[1] : 'Leave';
                const isWfh = leaveType.toLowerCase().includes('wfh') || leaveType.toLowerCase().includes('home');
                const isPending = leave.state === 'confirm';
                const isApproved = leave.state === 'validate' || leave.state === 'validate1';

                const cardBg = isPending
                  ? 'bg-[#FCF3CF] border-[#F9E79F]'
                  : isApproved
                  ? 'bg-[#D5F5E3] border-[#A9DFBF]'
                  : 'bg-[#FADBD8] border-[#F5B7B1]';

                return (
                  <div
                    key={leave.id}
                    className={`${cardBg} rounded-2xl border p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between`}
                  >
                    <div>
                      {/* Top: Employee & Badge */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white/85 text-slate-900 border border-slate-300 font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                            {empName.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-slate-900">{empName}</h4>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border mt-0.5 ${
                                isWfh
                                  ? 'bg-[#D6EAF8] text-slate-900 border-[#AED6F1]'
                                  : 'bg-white/85 text-slate-900 border-slate-300'
                              }`}
                            >
                              <span>{leaveType}</span>
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                            isPending
                              ? 'bg-amber-100 text-amber-900 border border-amber-400'
                              : isApproved
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-400'
                              : 'bg-rose-100 text-rose-900 border border-rose-400'
                          }`}
                        >
                          {isPending ? 'Pending' : isApproved ? 'Approved' : 'Refused'}
                        </span>
                      </div>

                      {/* Date Range & Days */}
                      <div className="p-3 rounded-xl bg-white/85 border border-slate-200/80 text-xs space-y-1 mb-3">
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="font-semibold text-slate-600">Duration:</span>
                          <strong className="text-slate-900">{leave.number_of_days} Day(s)</strong>
                        </div>
                        <div className="flex items-center justify-between text-slate-700 font-mono text-[11px]">
                          <span>{leave.request_date_from || leave.date_from?.split(' ')[0]}</span>
                          <span className="text-slate-400">&rarr;</span>
                          <span>{leave.request_date_to || leave.date_to?.split(' ')[0]}</span>
                        </div>
                      </div>

                      {/* Reason */}
                      <p className="text-xs text-slate-800 italic bg-white/70 p-2.5 rounded-xl border border-slate-200/70">
                        "{leave.name || 'Personal Reason / Sprint Assignment'}"
                      </p>
                    </div>

                    {/* Action Buttons */}
                    {isPending && (
                      <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-amber-300">
                        <button
                          type="button"
                          onClick={() => onApprove(leave.id)}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          <CheckCircle2 size={14} />
                          <span>Approve</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onReject(leave.id)}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          <XCircle size={14} />
                          <span>Reject</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* SUB-VIEW 2: YEARLY PERMANENT LEAVES & CORPORATE HOLIDAYS */}
      {subTab === 'holidays' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Calendar size={15} className="text-emerald-600" />
                <span>Select Calendar Year:</span>
              </span>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                {['2025', '2026', '2027'].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setHolidayYear(yr)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      holidayYear === yr
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-emerald-900 bg-emerald-100 px-3 py-1.5 rounded-xl border border-emerald-200">
                {holidays.length} Permanent Holidays Active for {holidayYear}
              </span>
            </div>
          </div>

          {/* Informational Guidance Alert */}
          <div className="bg-[#E8F8F5] border border-[#A3E4D7] rounded-2xl p-4 flex items-start gap-3 text-slate-800">
            <Sparkles size={20} className="text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-emerald-950">
                Automatic Employee Calendar Synchronization
              </p>
              <p className="text-emerald-900">
                All permanent leaves scheduled here (such as Dussehra, Diwali, New Year, Republic Day, Christmas) immediately reflect on every employee's personal Monthly Calendar view with their leave names, highlighted in dark festive shades with weekends in darker non-working shades.
              </p>
            </div>
          </div>

          {/* Holidays Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {holidays.length === 0 ? (
              <div className="col-span-full bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
                <Calendar size={36} className="mx-auto mb-2 text-slate-400" />
                <h4 className="font-bold text-slate-800 text-sm">No Permanent Leaves for {holidayYear}</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Click the "+ Add Permanent Leave / Holiday" button above to schedule holidays like Diwali, Dussehra, and New Year.
                </p>
              </div>
            ) : (
              holidays.map((hol) => {
                const dateObj = new Date(hol.date);
                const dayOfWeek = isNaN(dateObj)
                  ? ''
                  : dateObj.toLocaleDateString('en-US', { weekday: 'long' });
                const formattedDate = isNaN(dateObj)
                  ? hol.date
                  : dateObj.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

                return (
                  <div
                    key={hol.id}
                    className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-2xs hover:shadow-md hover:border-emerald-400 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      {/* Top ribbon: Category tag & delete */}
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <Award size={11} />
                          <span>{hol.category || 'Company Holiday'}</span>
                        </span>

                        <button
                          type="button"
                          onClick={() => handleDeleteHoliday(hol.id, hol.name)}
                          title="Remove permanent holiday"
                          className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {/* Holiday Name */}
                      <h4 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                        {hol.name}
                      </h4>

                      {/* Date Badge */}
                      <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-black text-xs shadow-2xs">
                            {hol.date.split('-')[2] || '01'}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">{formattedDate}</p>
                            <p className="text-[10px] font-semibold text-slate-500">{dayOfWeek}</p>
                          </div>
                        </div>

                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          Full Day Off
                        </span>
                      </div>

                      {/* Description / Notes */}
                      {hol.description && (
                        <p className="mt-2.5 text-xs text-slate-600 italic bg-emerald-50/40 p-2 rounded-lg border border-emerald-100/60">
                          {hol.description}
                        </p>
                      )}
                    </div>

                    {/* Bottom Status Indicator */}
                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">Employee Calendar:</span>
                      <span className="font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 size={12} />
                        <span>Active &amp; Highlighted</span>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Holiday Creation Modal */}
      <CreateHolidayModal
        isOpen={isHolidayModalOpen}
        onClose={() => setIsHolidayModalOpen(false)}
        onSuccess={refreshHolidays}
        initialYear={holidayYear}
      />
    </div>
  );
}
