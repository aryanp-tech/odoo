// src/components/hr/tabs/HrPmsTab.jsx
// Enterprise Performance Management System (PMS) Hub for HR Operations
// Clean, modern, high-contrast typography with pastel palette accents (#FED7AA).
// Manageable by Quarter and Year.

import React, { useState, useMemo } from 'react';
import {
  Award,
  Plus,
  Search,
  CheckCircle2,
  Send,
  UserCheck,
  Eye,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { callOdooKw } from '../../../services/api/apiSlice';
import { extractPmsPeriod } from '../../../services/employeeService';

export default function HrPmsTab({
  reviews = [],
  onOpenReview,
  onOpenDispatchModal,
  onRefresh,
}) {
  const [selectedYear, setSelectedYear] = useState('all'); // 'all' | '2026' | '2025' ...
  const [selectedQuarter, setSelectedQuarter] = useState('all'); // 'all' | '1' | '2' | '3' | '4'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' (received by HR) | 'submit_manager' | 'done'
  const [searchQuery, setSearchQuery] = useState('');

  // Helper to extract Quarter and Year from a review
  const getReviewPeriod = (rev) => extractPmsPeriod(rev);

  // Saved Historical & Active PMS Quarter Cycles grouped by (Year, Quarter)
  const savedQuarterArchives = useMemo(() => {
    const groups = new Map();
    reviews.forEach((rev) => {
      const p = extractPmsPeriod(rev);
      const key = `${p.year}-Q${p.qNumber}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          year: p.year,
          qNumber: p.qNumber,
          label: `Q${p.qNumber} ${p.year}`,
          total: 0,
          received: 0,
          done: 0,
        });
      }
      const g = groups.get(key);
      g.total++;
      if (rev.state === 'submit_manager' || rev.state === 'done') g.received++;
      if (rev.state === 'done') g.done++;
    });
    return Array.from(groups.values()).sort((a, b) => {
      if (a.year !== b.year) return Number(b.year) - Number(a.year);
      return Number(b.qNumber) - Number(a.qNumber);
    });
  }, [reviews]);

  // Available Years dynamically derived from records
  const availableYears = useMemo(() => {
    const yrs = new Set(['2026', '2025', '2024']);
    reviews.forEach((r) => {
      const p = extractPmsPeriod(r);
      if (p.year) yrs.add(p.year);
    });
    return Array.from(yrs).sort().reverse();
  }, [reviews]);

  // 1. KPI Counts filtered by Year & Quarter
  const stats = useMemo(() => {
    const matchingPeriod = reviews.filter((rev) => {
      const period = getReviewPeriod(rev);
      if (selectedYear !== 'all' && period.year !== selectedYear) return false;
      if (selectedQuarter !== 'all' && period.qNumber !== selectedQuarter) return false;
      return true;
    });

    const sentTotal = matchingPeriod.length;
    const draft = matchingPeriod.filter((r) => r.state === 'draft').length;
    const sent = matchingPeriod.filter((r) => r.state === 'sent').length;
    const submit = matchingPeriod.filter((r) => r.state === 'submit').length;
    const awaitingSubmissions = draft + sent + submit;
    const submitManager = matchingPeriod.filter((r) => r.state === 'submit_manager').length;
    const done = matchingPeriod.filter((r) => r.state === 'done').length;
    const receivedByHr = submitManager + done;

    return {
      sentTotal,
      draft,
      sent,
      submit,
      awaitingSubmissions,
      submitManager,
      done,
      receivedByHr,
    };
  }, [reviews, selectedYear, selectedQuarter]);

  // 2. HR Inbox ONLY displays forms submitted by BOTH Employee & Manager ('submit_manager' | 'done')
  const filteredReviews = useMemo(() => {
    return reviews.filter((rev) => {
      if (rev.state !== 'submit_manager' && rev.state !== 'done') return false;

      const period = getReviewPeriod(rev);

      // Year Filter
      if (selectedYear !== 'all' && period.year !== selectedYear) return false;

      // Quarter Filter
      if (selectedQuarter !== 'all' && period.qNumber !== selectedQuarter) return false;

      // Status Filter
      if (statusFilter !== 'all' && rev.state !== statusFilter) return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const empName = (Array.isArray(rev.name) ? rev.name[1] : rev.name || '').toLowerCase();
        const deptName = (Array.isArray(rev.department) ? rev.department[1] : '').toLowerCase();
        const desig = (rev.designation || '').toLowerCase();
        if (!empName.includes(q) && !deptName.includes(q) && !desig.includes(q)) return false;
      }

      return true;
    });
  }, [reviews, selectedYear, selectedQuarter, statusFilter, searchQuery]);

  // Quick Action: Mark as Done
  const handleQuickSetDone = async (reviewId) => {
    try {
      await callOdooKw('quarterly.review', 'set_done', [[reviewId]]);
      toast.success('Review marked as Done & completed!');
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error(err);
      toast.error('Failed to mark review as done');
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-150 text-slate-900">
      {/* YEAR & QUARTER MANAGEMENT RIBBON & ACTIONS */}
      <div className="bg-white rounded-2xl p-4 shadow-2xs border border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Quarter & Year Selector Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-wrap">
          {/* Quarter Selector */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider mr-1 flex items-center gap-1.5">
              <Calendar size={14} className="text-slate-600" />
              <span>Quarter:</span>
            </span>
            {[
              { id: 'all', label: 'All Quarters' },
              { id: '1', label: 'Q1 (Jan - Mar)' },
              { id: '2', label: 'Q2 (Apr - Jun)' },
              { id: '3', label: 'Q3 (Jul - Sep)' },
              { id: '4', label: 'Q4 (Oct - Dec)' },
            ].map((q) => {
              const isActive = selectedQuarter === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedQuarter(q.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer ${
                    isActive
                      ? 'bg-orange-600 text-white font-bold shadow-xs'
                      : 'bg-white/80 hover:bg-orange-50 text-slate-700 font-semibold border border-slate-200/60'
                  }`}
                >
                  {q.label}
                </button>
              );
            })}
          </div>

          {/* Year Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider mr-1">
              Year:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedYear('all')}
                className={`px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer ${
                  selectedYear === 'all'
                    ? 'bg-orange-600 text-white font-bold shadow-xs'
                    : 'bg-white/80 hover:bg-orange-50 text-slate-700 font-semibold border border-slate-200/60'
                }`}
              >
                All Years
              </button>
              {availableYears.map((yr) => {
                const isActive = selectedYear === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedYear(yr)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer ${
                      isActive
                        ? 'bg-orange-600 text-white font-bold shadow-xs'
                        : 'bg-white/80 hover:bg-orange-50 text-slate-700 font-semibold border border-slate-200/60'
                    }`}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Action Button: New PMS Review Cycle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenDispatchModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Plus size={15} />
            <span>+ New PMS Review Cycle</span>
          </button>
        </div>
      </div>

      {/* SAVED QUARTERLY PMS ARCHIVES */}
      {savedQuarterArchives.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 mr-1">
            Quarters:
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedYear('all');
              setSelectedQuarter('all');
            }}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
              selectedYear === 'all' && selectedQuarter === 'all'
                ? 'bg-orange-50 text-orange-700 border-orange-200'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            All ({reviews.length})
          </button>
          {savedQuarterArchives.map((arch) => {
            const isSelected = selectedYear === arch.year && selectedQuarter === arch.qNumber;
            return (
              <button
                key={arch.key}
                type="button"
                onClick={() => {
                  setSelectedYear(arch.year);
                  setSelectedQuarter(arch.qNumber);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer border flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-orange-50 text-orange-700 border-orange-300 shadow-2xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                }`}
              >
                <span>{arch.label}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white border border-slate-200 text-slate-700">
                  {arch.received}/{arch.total}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* KPI RIBBON */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border bg-white border-slate-200/90 shadow-2xs">
          <span className="text-[10px] uppercase tracking-wider block font-black text-orange-700">
            Sent to Employees
          </span>
          <div className="text-2xl mt-1 font-black text-slate-900">{stats.sentTotal}</div>
        </div>

        <div className="p-4 rounded-2xl border bg-white border-slate-200/90 shadow-2xs">
          <span className="text-[10px] uppercase tracking-wider block font-black text-orange-700">
            Pending Emp &amp; Manager
          </span>
          <div className="text-2xl mt-1 font-black text-slate-900">{stats.awaitingSubmissions}</div>
          <span className="text-[11px] text-slate-500 font-medium block mt-0.5">
            {stats.sent} Emp • {stats.submit} Mgr
          </span>
        </div>

        <button
          type="button"
          onClick={() => setStatusFilter('submit_manager')}
          className={`p-4 rounded-2xl border bg-white text-left transition-all cursor-pointer shadow-2xs ${
            statusFilter === 'submit_manager'
              ? 'border-orange-500 ring-2 ring-orange-200'
              : 'border-slate-200/90 hover:border-orange-300'
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider block font-black text-orange-700">
            Received by HR
          </span>
          <div className="text-2xl mt-1 font-black text-slate-900">{stats.submitManager}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('done')}
          className={`p-4 rounded-2xl border bg-white text-left transition-all cursor-pointer shadow-2xs ${
            statusFilter === 'done'
              ? 'border-orange-500 ring-2 ring-orange-200'
              : 'border-slate-200/90 hover:border-orange-300'
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider block font-black text-orange-700">
            Completed
          </span>
          <div className="text-2xl mt-1 font-black text-slate-900">{stats.done}</div>
        </button>
      </div>

      {/* Dispatched Count Banner */}
      {stats.sentTotal > 0 && (
        <div className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-white border border-orange-200 text-orange-600 flex items-center justify-center shrink-0">
              <Send size={13} />
            </div>
            <span className="font-bold text-slate-900">
              PMS sent to {stats.sentTotal} {stats.sentTotal === 1 ? 'employee' : 'employees'}
            </span>
          </div>
          <span className="text-[11px] font-bold text-orange-700 bg-white px-3 py-1 rounded-full border border-orange-200 shrink-0">
            {stats.receivedByHr} / {stats.sentTotal} received
          </span>
        </div>
      )}

      {/* STATUS FILTER BAR & SEARCH */}
      <div className="bg-white rounded-2xl p-3 shadow-2xs border border-slate-200/90 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all', label: `All Received by HR (${stats.receivedByHr})` },
            { key: 'submit_manager', label: `Awaiting HR Sign-off (${stats.submitManager})` },
            { key: 'done', label: `Completed (${stats.done})` },
          ].map((pill) => {
            const isSelected = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-orange-600 text-white font-bold shadow-xs'
                    : 'bg-slate-50 hover:bg-orange-50 text-slate-700 hover:text-orange-700 font-semibold border border-slate-200/80'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search received reviews..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden border border-slate-200 focus:border-orange-400"
          />
        </div>
      </div>

      {/* APPRAISALS DATA DIRECTORY / TABLE */}
      <div className="bg-white rounded-3xl overflow-hidden shadow-xs border border-slate-200/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Employee Name &amp; Dept</th>
                <th className="px-4 py-3.5">Quarter &amp; Year</th>
                <th className="px-4 py-3.5">Review Lifecycle</th>
                <th className="px-4 py-3.5">Key Timestamps</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReviews.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-500 bg-white">
                    <div className="max-w-md mx-auto space-y-1.5">
                      <Award size={32} className="mx-auto text-orange-400" />
                      <p className="font-bold text-slate-800">
                        {stats.awaitingSubmissions > 0
                          ? `Sent to ${stats.sentTotal} ${stats.sentTotal === 1 ? 'employee' : 'employees'} — ${stats.awaitingSubmissions} pending submission`
                          : 'No PMS Forms Received'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredReviews.map((rev) => {
                  const empName = Array.isArray(rev.name) ? rev.name[1] : rev.name || 'Staff';
                  const dept = Array.isArray(rev.department) ? rev.department[1] : 'Technology';
                  const period = getReviewPeriod(rev);

                  // Lifecycle badge styling (only submit_manager & done appear in HR inbox)
                  let statusBadge = (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                      <UserCheck size={11} className="text-orange-600" />
                      <span>Submitted By Manager</span>
                    </span>
                  );

                  if (rev.state === 'done') {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-800 border border-orange-200">
                        <CheckCircle2 size={11} className="text-orange-700" />
                        <span>Done (Completed)</span>
                      </span>
                    );
                  }

                  const rowBg = 'bg-white hover:bg-orange-50/40';
                  const avatarBg = 'bg-orange-50 text-orange-700 border-orange-200';

                  return (
                    <tr key={rev.id} className={`${rowBg} transition-colors border-b border-slate-100/80`}>
                      {/* 1. Employee Name & Dept */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl ${avatarBg} border font-black text-xs flex items-center justify-center shrink-0 shadow-2xs`}>
                            {empName.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900 leading-tight">{empName}</h4>
                            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                              {rev.designation || 'Software Engineer'} &bull;{' '}
                              <span className="text-slate-700 font-semibold">{dept}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* 2. Quarter & Year */}
                      <td className="px-4 py-4">
                        <span className="text-xs font-bold text-slate-900 block">
                          {period.fullLabel}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono font-medium">
                          {rev.quarter_start_date && rev.quarter_end_date
                            ? `${rev.quarter_start_date} to ${rev.quarter_end_date}`
                            : 'Active Review Cycle'}
                        </span>
                      </td>

                      {/* 3. Review Lifecycle */}
                      <td className="px-4 py-4">{statusBadge}</td>

                      {/* 4. Key Timestamps */}
                      <td className="px-4 py-4 text-[11px] text-slate-600 font-mono">
                        {rev.complete_date ? (
                          <div className="text-orange-700 font-semibold">
                            Completed: {rev.complete_date}
                          </div>
                        ) : rev.mail_send_date ? (
                          <div>Dispatched: {rev.mail_send_date}</div>
                        ) : rev.create_quarter_date ? (
                          <div>Created: {rev.create_quarter_date}</div>
                        ) : (
                          <div>Active</div>
                        )}
                      </td>

                      {/* 5. Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          {/* Direct Quick Action: Complete / Mark as Done */}
                          {rev.state === 'submit_manager' && (
                            <button
                              type="button"
                              onClick={() => handleQuickSetDone(rev.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 font-bold text-xs transition-colors cursor-pointer"
                            >
                              <CheckCircle2 size={12} />
                              <span>Approve</span>
                            </button>
                          )}

                          {/* Inspect / View Review Details */}
                          <button
                            type="button"
                            onClick={() => onOpenReview && onOpenReview(rev.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors cursor-pointer"
                          >
                            <Eye size={13} />
                            <span>View Review</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
