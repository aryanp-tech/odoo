// src/components/hr/tabs/HrLeavesTab.jsx
// Comprehensive Leave Approvals & Company Yearly Permanent Holidays Management

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Calendar,
  Plus,
  Trash2,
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
  isLeavePendingHrApproval,
  doesLeaveRequirePmApproval,
} from '../../../services/employeeService';
import HrHeroShell from '../HrHeroShell';

export default function HrLeavesTab({
  leaves = [],
  employees = [],
  leaveStatusFilter,
  setLeaveStatusFilter,
  onApprove,
  onReject,
  headerTitle = 'Leave & WFH Approvals',
  onSync,
  isLoading = false,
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
      {/* 1. Header + Master Tab Switcher in ONE Orange Hero Container */}
      <HrHeroShell title={headerTitle} onSync={onSync} isLoading={isLoading}>
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              subTab === 'requests'
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-white/90 text-slate-800 hover:text-black border border-slate-200/80 hover:bg-white'
            }`}
          >
            <ListFilter size={14} />
            <span>Employee Leave Requests</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                subTab === 'requests' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-800'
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
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-white/90 text-slate-800 hover:text-black border border-slate-200/80 hover:bg-white'
            }`}
          >
            <CalendarDays size={14} />
            <span>Yearly Holidays</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                subTab === 'holidays' ? 'bg-white/25 text-white' : 'bg-orange-100 text-orange-800'
              }`}
            >
              {holidays.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {subTab === 'holidays' && (
            <button
              type="button"
              onClick={() => setIsHolidayModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus size={14} />
              <span>Add Holiday</span>
            </button>
          )}
        </div>
      </div>
      </HrHeroShell>

      {/* SUB-VIEW 1: EMPLOYEE LEAVE REQUESTS */}
      {subTab === 'requests' && (
        <div className="space-y-4">
          {/* Status Filter Pills */}
          <div className="bg-white/90 rounded-2xl border border-slate-200 p-3 shadow-2xs flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLeaveStatusFilter('confirm')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                leaveStatusFilter === 'confirm'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-800 hover:text-black border border-slate-200/80'
              }`}
            >
              Pending HR Approval ({leaves.filter((l) => isLeavePendingHrApproval(l, employees)).length})
            </button>

            <button
              type="button"
              onClick={() => setLeaveStatusFilter('validate')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                leaveStatusFilter === 'validate'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-800 hover:text-black border border-slate-200/80'
              }`}
            >
              Approved ({leaves.filter((l) => l.state === 'validate').length})
            </button>

            <button
              type="button"
              onClick={() => setLeaveStatusFilter('refuse')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                leaveStatusFilter === 'refuse'
                  ? 'bg-orange-600 text-white shadow-xs'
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
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-800 hover:text-black border border-slate-200/80'
              }`}
            >
              All Requests ({leaves.length})
            </button>
          </div>

          {/* Leave Requests Cards / Grid with distinct, meaningful background colors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {leaves
              .filter((l) => {
                if (leaveStatusFilter === 'confirm') return isLeavePendingHrApproval(l, employees);
                if (leaveStatusFilter === 'validate') return l.state === 'validate';
                if (leaveStatusFilter === 'refuse') return l.state === 'refuse';
                return true;
              })
              .map((leave) => {
                const empName = Array.isArray(leave.employee_id) ? leave.employee_id[1] : 'Employee';
                const leaveType = Array.isArray(leave.holiday_status_id) ? leave.holiday_status_id[1] : 'Leave';
                const isWfh = leaveType.toLowerCase().includes('wfh') || leaveType.toLowerCase().includes('home');
                const isPendingHr = isLeavePendingHrApproval(leave, employees);
                const isAwaitingPm = leave.state === 'confirm' && !isPendingHr && doesLeaveRequirePmApproval(leave, employees);
                const isApproved = leave.state === 'validate';

                const cardBg = isPendingHr
                  ? 'bg-white border-orange-200'
                  : isApproved
                  ? 'bg-white border-slate-200/90'
                  : 'bg-white border-slate-200';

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
                                  ? 'bg-orange-50 text-orange-700 border-orange-200'
                                  : 'bg-white/85 text-slate-900 border-slate-300'
                              }`}
                            >
                              <span>{leaveType}</span>
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                            isPendingHr || isAwaitingPm
                              ? 'bg-orange-100 text-orange-900 border border-orange-400'
                              : isApproved
                              ? 'bg-orange-100 text-orange-900 border border-orange-400'
                              : 'bg-slate-100 text-slate-900 border border-slate-300'
                          }`}
                        >
                          {isAwaitingPm
                            ? 'Awaiting PM/TL'
                            : isPendingHr
                            ? (leave.state === 'validate1' ? 'PM Approved • Pending HR' : 'Pending HR')
                            : isApproved
                            ? 'Approved'
                            : 'Refused'}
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
                    {isPendingHr && (
                      <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-orange-300">
                        <button
                          type="button"
                          onClick={() => onApprove(leave.id)}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          <CheckCircle2 size={14} />
                          <span>Approve</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onReject(leave.id)}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-600 hover:bg-slate-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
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
                <Calendar size={15} className="text-orange-600" />
                <span>Year:</span>
              </span>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                {['2025', '2026', '2027'].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setHolidayYear(yr)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      holidayYear === yr
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-orange-700 bg-orange-50 px-3 py-1.5 rounded-xl border border-orange-200">
                {holidays.length} Holidays ({holidayYear})
              </span>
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
                    className="bg-white rounded-2xl border border-orange-200 p-4 shadow-2xs hover:shadow-md hover:border-orange-400 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      {/* Top ribbon: Category tag & delete */}
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-300">
                          <Award size={11} />
                          <span>{hol.category || 'Company Holiday'}</span>
                        </span>

                        <button
                          type="button"
                          onClick={() => handleDeleteHoliday(hol.id, hol.name)}
                          title="Remove permanent holiday"
                          className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-orange-50 transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {/* Holiday Name */}
                      <h4 className="text-sm font-bold text-slate-900 group-hover:text-orange-700 transition-colors leading-snug">
                        {hol.name}
                      </h4>

                      {/* Date Badge */}
                      <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-orange-700 text-white flex items-center justify-center font-black text-xs shadow-2xs">
                            {hol.date.split('-')[2] || '01'}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">{formattedDate}</p>
                            <p className="text-[10px] font-semibold text-slate-500">{dayOfWeek}</p>
                          </div>
                        </div>

                        <span className="text-[10px] font-bold text-orange-800 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200">
                          Full Day Off
                        </span>
                      </div>

                      {/* Description / Notes */}
                      {hol.description && (
                        <p className="mt-2.5 text-xs text-slate-600 italic bg-orange-50 p-2 rounded-lg border border-orange-100">
                          {hol.description}
                        </p>
                      )}
                    </div>

                    {/* Bottom Status Indicator */}
                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">Employee Calendar:</span>
                      <span className="font-bold text-orange-700 flex items-center gap-1">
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
