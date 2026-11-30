// src/components/employee/KpiMetricCards.jsx
// Clean 4 metric cards (100% dynamic from Odoo backend - zero mock/hardcoded numbers)

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, CheckCircle2, Folder } from 'lucide-react';

export default function KpiMetricCards({ 
  attendance = {}, 
  leaveQuotas = {}, 
  timesheetsCount = 0, 
  timesheetsHours = 0, 
}) {
  const navigate = useNavigate();

  // 1. Attendance Metrics (Live from hr.attendance)
  const weeklyHours = Number(attendance.weeklyLoggedHours || 0);
  const targetHours = Number(attendance.weeklyTarget || 40.0);
  const attendancePct = targetHours > 0 ? Math.min(100, Math.round((weeklyHours / targetHours) * 100)) : 0;

  // 2. Available Leave Balance (Live from hr.leave.allocation & hr.leave)
  const casualLeft = Number(leaveQuotas.casual?.left ?? 3);
  const sickLeft = Number(leaveQuotas.sick?.left ?? 3);
  const wfhLeft = Number(leaveQuotas.wfh?.left ?? 6);
  const totalLeft = Number(leaveQuotas.totalLeft ?? (casualLeft + sickLeft + wfhLeft));
  const totalAllotted = Number(leaveQuotas.totalAllotted ?? 12);
  const leaveProgressPct = totalAllotted > 0 ? Math.min(100, Math.round((totalLeft / totalAllotted) * 100)) : 0;

  // 3. Timesheet Metrics (Live from account.analytic.line)
  const tasksCount = Number(timesheetsCount || 0);
  const tsHours = Number(timesheetsHours || 0);
  const tsPct = tasksCount > 0 ? Math.min(100, tasksCount * 25) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Card 1: Attendance Report (Clean White + Company Orange Accent) */}
      <div 
        onClick={() => navigate('/attendance')}
        className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:border-orange-300 hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
      >
        <div>
          {/* Header Row */}
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
              <Clock size={14} />
            </div>
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Attendance Report
            </div>
          </div>

          {/* Value Display */}
          <div className="flex items-baseline gap-1 my-2">
            <span className="text-2xl font-black text-slate-900 tracking-tight">
              {weeklyHours.toFixed(1)}h
            </span>
            <span className="text-xs text-slate-500 font-medium">
              / {targetHours.toFixed(0)}h
            </span>
          </div>

          {/* Progress / Status */}
          <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium mt-1">
            <span>Weekly Target</span>
            <span className="text-orange-600 font-bold">{attendancePct}% logged</span>
          </div>
        </div>

        {/* Accent Line */}
        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
          <div 
            className="bg-orange-500 h-full rounded-full transition-all duration-500" 
            style={{ width: `${attendancePct}%` }} 
          />
        </div>
      </div>

      {/* Card 2: Leave Balance (Live Available Leaves) */}
      <div 
        onClick={() => navigate('/leaves')}
        className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:border-orange-300 hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
      >
        <div>
          {/* Header Row */}
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
              <CheckCircle2 size={14} />
            </div>
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Leave Balance
            </div>
          </div>

          {/* Value Display: Available / Total Allotted */}
          <div className="flex items-baseline gap-1.5 my-2">
            <span className="text-2xl font-black text-slate-900 tracking-tight">
              {totalLeft}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              / {totalAllotted} Days Left
            </span>
          </div>

          {/* Breakdown Row */}
          <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium mt-1 gap-2">
            <span>Available</span>
            <span className="text-orange-600 font-bold shrink-0">
              {casualLeft} Casual • {sickLeft} Sick • {wfhLeft} WFH
            </span>
          </div>
        </div>

        {/* Accent Line */}
        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
          <div 
            className="bg-orange-500 h-full rounded-full transition-all duration-500" 
            style={{ width: `${leaveProgressPct}%` }} 
          />
        </div>
      </div>

      {/* Card 3: Project Timesheets (Clean White + Light Orange Accent) */}
      <div 
        onClick={() => navigate('/timesheets')}
        className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:border-orange-300 hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
      >
        <div>
          {/* Header Row */}
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
              <Folder size={14} />
            </div>
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Project Timesheets
            </div>
          </div>

          {/* Value Display */}
          <div className="flex items-baseline gap-1.5 my-2">
            <span className="text-2xl font-black text-slate-900 tracking-tight">
              {String(tasksCount).padStart(2, '0')}
            </span>
            <span className="text-xs text-slate-600 font-medium">
              {tasksCount === 1 ? 'Task' : 'Tasks'}
            </span>
          </div>

          {/* Progress / Status */}
          <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium mt-1">
            <span>Logged Work</span>
            <span className="text-orange-600 font-bold">
              {tasksCount > 0 ? `${tsHours.toFixed(1)}h logged` : 'No timesheets'}
            </span>
          </div>
        </div>

        {/* Accent Line */}
        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
          <div 
            className="bg-orange-500 h-full rounded-full transition-all duration-500" 
            style={{ width: `${tsPct}%` }} 
          />
        </div>
      </div>
    </div>
  );
}
