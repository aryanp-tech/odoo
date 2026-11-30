// src/components/employee/QuickActionsCard.jsx
// Clean Quick Actions & Shortcuts for core operational modules

import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarPlus,
  FileSpreadsheet,
  Laptop,
  LifeBuoy,
  Layers,
} from 'lucide-react';

export default function QuickActionsCard() {
  const navigate = useNavigate();

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
      {/* 1. Card Header */}
      <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
        <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
          <Layers size={16} />
        </div>
        <h3 className="text-sm font-bold text-slate-900 leading-tight">
          Quick Actions
        </h3>
      </div>

      {/* 2. 2x2 Clean Action Tiles */}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <button
          type="button"
          onClick={() => navigate('/leaves')}
          className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-orange-50/60 hover:border-orange-200 transition-all text-left cursor-pointer flex flex-col items-start gap-2 group shadow-2xs"
        >
          <div className="w-8 h-8 rounded-lg bg-white text-orange-600 border border-orange-100 flex items-center justify-center">
            <CalendarPlus size={16} />
          </div>
          <div className="text-xs font-bold text-slate-900 leading-tight group-hover:text-orange-700 transition-colors">
            Apply Leave
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/timesheets')}
          className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-orange-50/60 hover:border-orange-200 transition-all text-left cursor-pointer flex flex-col items-start gap-2 group shadow-2xs"
        >
          <div className="w-8 h-8 rounded-lg bg-white text-orange-600 border border-orange-100 flex items-center justify-center">
            <FileSpreadsheet size={16} />
          </div>
          <div className="text-xs font-bold text-slate-900 leading-tight group-hover:text-orange-700 transition-colors">
            Log Timesheet
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/assets')}
          className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-orange-50/60 hover:border-orange-200 transition-all text-left cursor-pointer flex flex-col items-start gap-2 group shadow-2xs"
        >
          <div className="w-8 h-8 rounded-lg bg-white text-orange-600 border border-orange-100 flex items-center justify-center">
            <Laptop size={16} />
          </div>
          <div className="text-xs font-bold text-slate-900 leading-tight group-hover:text-orange-700 transition-colors">
            Hardware &amp; Devices
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/tickets?tab=new')}
          className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-orange-50/60 hover:border-orange-200 transition-all text-left cursor-pointer flex flex-col items-start gap-2 group shadow-2xs"
        >
          <div className="w-8 h-8 rounded-lg bg-white text-orange-600 border border-orange-100 flex items-center justify-center">
            <LifeBuoy size={16} />
          </div>
          <div className="text-xs font-bold text-slate-900 leading-tight group-hover:text-orange-700 transition-colors">
            Raise Ticket
          </div>
        </button>
      </div>
    </div>
  );
}
