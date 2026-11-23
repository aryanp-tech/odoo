// src/components/hr/tabs/HrLeavesTab.jsx
import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

export default function HrLeavesTab({
  leaves,
  leaveStatusFilter,
  setLeaveStatusFilter,
  onApprove,
  onReject,
}) {
  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Filter Pills Container */}
      <div className="bg-[#DDEBF7] rounded-2xl border border-[#BDD7EE] p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLeaveStatusFilter('confirm')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              leaveStatusFilter === 'confirm'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-white/90 text-slate-800 hover:text-black border border-slate-200/80'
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
                : 'bg-white/90 text-slate-800 hover:text-black border border-slate-200/80'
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
                : 'bg-white/90 text-slate-800 hover:text-black border border-slate-200/80'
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
                : 'bg-white/90 text-slate-800 hover:text-black border border-slate-200/80'
            }`}
          >
            All Requests ({leaves.length})
          </button>
        </div>

        <span className="text-xs font-bold text-slate-600">
          Real-time Odoo hr.leave integration
        </span>
      </div>

      {/* Leave Requests Cards / Grid with distinct, meaningful pastel background colors */}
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
                        <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border mt-0.5 ${
                          isWfh
                            ? 'bg-[#D6EAF8] text-slate-900 border-[#AED6F1]'
                            : 'bg-white/85 text-slate-900 border-slate-300'
                        }`}>
                          <span>{leaveType}</span>
                        </span>
                      </div>
                    </div>

                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                      isPending
                        ? 'bg-amber-100 text-amber-900 border border-amber-400'
                        : isApproved
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-400'
                        : 'bg-rose-100 text-rose-900 border border-rose-400'
                    }`}>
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
  );
}
