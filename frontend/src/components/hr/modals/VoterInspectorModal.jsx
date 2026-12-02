// src/components/hr/modals/VoterInspectorModal.jsx
import React, { useState, useMemo } from 'react';
import { Users, Search, CheckCircle2, Clock, Trash2, X } from 'lucide-react';

export default function VoterInspectorModal({ data, onClose, onRecordVote, onClearVote }) {
  const [searchQuery, setSearchQuery] = useState('');
  const {
    pollTitle,
    filterType,
    optionLetter,
    optionLabel,
    employeesList = [],
    stats = {},
  } = data;

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return employeesList;
    return employeesList.filter((emp) => {
      const nameMatch = (emp.name || '').toLowerCase().includes(q);
      const deptMatch = Array.isArray(emp.department_id)
        ? emp.department_id[1].toLowerCase().includes(q)
        : false;
      const titleMatch = (emp.job_title || '').toLowerCase().includes(q);
      return nameMatch || deptMatch || titleMatch;
    });
  }, [employeesList, searchQuery]);

  let title = 'Voter Directory';
  let badgeText = `${filteredEmployees.length} Employees`;
  let badgeColor = 'bg-orange-50 text-orange-700 border-orange-200';

  if (filterType === 'option') {
    title = `Voters for Option ${optionLetter}: "${optionLabel}"`;
    badgeText = `${filteredEmployees.length} of ${stats.votedCount || 0} votes`;
    badgeColor = 'bg-[#F8FAFC] text-slate-900 border-[#E2E8F0]';
  } else if (filterType === 'voted') {
    title = 'All Employees Who Voted';
    badgeText = `${filteredEmployees.length} of ${stats.totalHeadcount || 0} employees`;
    badgeColor = 'bg-[#FBD9BB] text-slate-900 border-[#FFAD66]';
  } else if (filterType === 'not_voted') {
    title = 'Employees Pending Vote (Not Voted Yet)';
    badgeText = `${filteredEmployees.length} Pending`;
    badgeColor = 'bg-[#F9E5C9] text-slate-900 border-[#F6EAC2]';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="p-5 bg-[#F8FAFC] text-slate-900 border-b border-[#E2E8F0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/80 text-slate-900 border border-[#E2E8F0] flex items-center justify-center font-bold">
              <Users size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-black text-slate-900">{title}</h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeColor}`}>
                  {badgeText}
                </span>
              </div>
              <p className="text-[11px] text-slate-700 truncate max-w-md mt-0.5">
                Topic: {pollTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl hover:bg-white/60 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Search Bar Strip */}
        <div className="p-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search voter by employee name or department..."
              className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs placeholder:text-slate-400 focus:border-[#E2E8F0] transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Voter List Body */}
        <div className="p-4 overflow-y-auto divide-y divide-slate-100 space-y-2">
          {filteredEmployees.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Users size={32} className="mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-semibold text-slate-600">
                {filterType === 'not_voted'
                  ? 'All employees have cast their votes!'
                  : 'No employees found in this view'}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {searchQuery ? 'Try matching another name or filter' : ''}
              </p>
            </div>
          ) : (
            filteredEmployees.map((emp) => {
              const deptName = Array.isArray(emp.department_id)
                ? emp.department_id[1]
                : 'Latitude Tech';
              const empCode = `#EMP-${String(emp.id).padStart(3, '0')}`;
              const isVoted = Boolean(emp.optionId || (stats.ballots && stats.ballots[emp.id]));
              const votedOptId = emp.optionId || (stats.ballots && stats.ballots[emp.id]);
              const votedOption = stats.options?.find((o) => o.id === votedOptId);

              return (
                <div
                  key={emp.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group hover:bg-slate-50/80 p-2.5 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F8D4B5] text-slate-900 border border-[#E2E8F0] font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                      {emp.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">
                          {emp.name}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                          {empCode}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                        <span className="truncate max-w-[150px]">{emp.job_title || 'Engineer'}</span>
                        <span>•</span>
                        <span className="font-medium text-slate-600 truncate max-w-[150px]">{deptName}</span>
                      </div>
                    </div>
                  </div>

                  {/* Status & Quick Action Buttons */}
                  <div className="flex items-center gap-2 sm:self-center">
                    {isVoted && votedOption ? (
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-orange-50 text-orange-800 border border-orange-200">
                          <CheckCircle2 size={13} className="text-orange-600" />
                          <span>Voted Option {votedOption.letter}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onClearVote(emp.id)}
                          title="Reset employee vote"
                          className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-orange-50 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-orange-50 text-orange-800 border border-orange-200">
                          <Clock size={12} className="text-orange-600" />
                          <span>Pending Vote</span>
                        </span>
                        {/* Quick Action buttons for HR */}
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-slate-400 font-medium">Vote:</span>
                          {stats.options?.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onRecordVote(emp.id, opt.id)}
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200 transition-colors cursor-pointer"
                              title={`Vote Option ${opt.letter}: ${opt.label} for ${emp.name}`}
                            >
                              {opt.letter}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {filteredEmployees.length} of {employeesList.length} employees
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
