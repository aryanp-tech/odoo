// src/components/employee/UpcomingBirthdaysCard.jsx

import React from 'react';
import { Cake, Calendar } from 'lucide-react';

export default function UpcomingBirthdaysCard({ birthdays = [] }) {
  const items = Array.isArray(birthdays) ? birthdays : [];

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
            <Cake size={16} />
          </div>
          <h3 className="text-sm font-bold text-slate-900 leading-tight">
            Upcoming Birthdays
          </h3>
        </div>

        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 shadow-2xs">
          {items.length}
        </span>
      </div>

      {/* Birthday Cards */}
      {items.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-400">
          No upcoming birthdays in the next 60 days.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((person, idx) => (
            <div
              key={person.id}
              className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-orange-200 transition-all flex items-center justify-between gap-3 shadow-2xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-full ${idx % 2 === 0 ? 'bg-orange-600' : 'bg-slate-700'} text-white flex items-center justify-center text-xs font-bold shadow-xs shrink-0`}
                >
                  {person.avatarInitials}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {person.name}
                    </h4>
                    <span className="text-[10px] font-bold text-slate-600 bg-white border border-slate-200 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                      <Calendar size={11} className="text-orange-500" />
                      <span>{person.dateLabel}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {person.role} • <span className="font-medium text-slate-700">{person.department}</span>
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <span className="inline-block text-xs font-bold px-2 py-0.5 rounded-lg border bg-orange-50 text-orange-700 border-orange-200 shadow-2xs">
                  {person.countdown}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
