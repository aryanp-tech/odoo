// src/components/employee/WeeklyTelemetryCard.jsx
// Clean Weekly Attendance & Shift Telemetry (100% dynamic from backend hr.attendance)

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ArrowUpRight, Clock } from 'lucide-react';

export default function WeeklyTelemetryCard({ attendance = {} }) {
  const navigate = useNavigate();
  const telemetry = attendance.telemetryRows || [];

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
      {/* 1. Card Header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
            <Calendar size={16} />
          </div>
          <h3 className="text-sm font-bold text-slate-900 leading-tight">
            Weekly Attendance Telemetry
          </h3>
        </div>

        <button
          type="button"
          onClick={() => navigate('/attendance')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 border border-slate-200 shadow-2xs transition-colors cursor-pointer"
        >
          <span>Full Timesheet</span>
          <ArrowUpRight size={14} className="text-slate-500" />
        </button>
      </div>

      {/* 2. Telemetry Rows */}
      {telemetry.length === 0 ? (
        <div className="py-8 text-center text-slate-400">
          <Clock size={24} className="mx-auto text-orange-400 mb-1" />
          <p className="text-xs font-semibold text-slate-600">No shift records this week</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 mt-2">
          {telemetry.map((row) => (
            <div
              key={row.id}
              className={`py-3 flex items-center justify-between gap-4 text-xs px-2.5 rounded-lg transition-colors ${
                row.isToday ? 'bg-orange-50/60 border border-orange-200/80 shadow-2xs' : 'hover:bg-slate-50'
              }`}
            >
              {/* Day Column */}
              <div className="w-28 sm:w-32 flex items-center gap-2 font-bold text-slate-800 shrink-0">
                <span>{row.dateLabel}</span>
                {row.isActiveShift && (
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-600 shrink-0 animate-pulse"></span>
                )}
              </div>

              {/* Time Interval Column */}
              <div className="flex-1 text-center font-mono text-slate-600 text-xs truncate">
                <span className={row.isToday ? 'text-orange-700 font-bold' : ''}>
                  {row.punchIn} {row.punchOut ? `- ${row.punchOut}` : '- Active Shift'}
                </span>
              </div>

              {/* Hours Logged Column */}
              <div className="w-16 sm:w-20 text-right font-bold text-slate-900 shrink-0">
                {row.netTime}
              </div>

              {/* Status Pill Column */}
              <div className="min-w-[96px] text-right shrink-0">
                <span className={`inline-flex items-center justify-center whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-bold ${
                  row.isActiveShift
                    ? 'bg-orange-100 text-orange-800 border border-orange-200 shadow-2xs'
                    : 'bg-orange-50 text-orange-700 border border-orange-200'
                }`}>
                  {row.statusTag}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
