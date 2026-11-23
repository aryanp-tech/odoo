// src/components/hr/tabs/HrPmsTab.jsx
// Enterprise Performance Management System (PMS) Hub for HR Operations
// Clean, modern, high-contrast typography with pastel palette accents (#D7C0E0).
// Manageable by Quarter and Year.

import React, { useState, useMemo } from 'react';
import {
  Award,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Send,
  UserCheck,
  ChevronRight,
  Filter,
  Eye,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { callOdooKw } from '../../../services/api/apiSlice';

export default function HrPmsTab({
  reviews = [],
  employees = [],
  departments = [],
  currentUser,
  onOpenReview,
  onOpenDispatchModal,
  onTriggerCron,
  onRefresh,
}) {
  const [selectedYear, setSelectedYear] = useState('all'); // 'all' | '2026' | '2025' ...
  const [selectedQuarter, setSelectedQuarter] = useState('all'); // 'all' | '1' | '2' | '3' | '4'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'draft' | 'sent' | 'submit' | 'submit_manager' | 'done'
  const [searchQuery, setSearchQuery] = useState('');

  // Helper to extract Quarter and Year from a review
  const getReviewPeriod = (rev) => {
    let year = '2026';
    if (rev.quarter_start_date) {
      year = rev.quarter_start_date.split('-')[0];
    } else if (rev.create_quarter_date) {
      year = rev.create_quarter_date.split('-')[0];
    }

    let qNumber = '4';
    if (rev.quarter_name) {
      const qStr = String(rev.quarter_name).trim();
      if (['1', '2', '3', '4'].includes(qStr)) qNumber = qStr;
      else if (qStr.toUpperCase() === 'Q1') qNumber = '1';
      else if (qStr.toUpperCase() === 'Q2') qNumber = '2';
      else if (qStr.toUpperCase() === 'Q3') qNumber = '3';
      else if (qStr.toUpperCase() === 'Q4') qNumber = '4';
    } else if (rev.quarter_start_date) {
      const month = parseInt(rev.quarter_start_date.split('-')[1], 10);
      if (month >= 1 && month <= 3) qNumber = '1';
      else if (month >= 4 && month <= 6) qNumber = '2';
      else if (month >= 7 && month <= 9) qNumber = '3';
      else if (month >= 10 && month <= 12) qNumber = '4';
    } else if (rev.create_quarter_date) {
      const month = parseInt(rev.create_quarter_date.split('-')[1], 10);
      if (month >= 1 && month <= 3) qNumber = '1';
      else if (month >= 4 && month <= 6) qNumber = '2';
      else if (month >= 7 && month <= 9) qNumber = '3';
      else if (month >= 10 && month <= 12) qNumber = '4';
    }

    return {
      year,
      qNumber,
      quarterLabel: `Q${qNumber}`,
      fullLabel: `Q${qNumber} ${year}`,
    };
  };

  // Available Years dynamically derived from records
  const availableYears = useMemo(() => {
    const yrs = new Set(['2026', '2025']);
    reviews.forEach((r) => {
      const p = getReviewPeriod(r);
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

    const total = matchingPeriod.length;
    const draft = matchingPeriod.filter((r) => r.state === 'draft').length;
    const sent = matchingPeriod.filter((r) => r.state === 'sent').length;
    const submit = matchingPeriod.filter((r) => r.state === 'submit').length;
    const submitManager = matchingPeriod.filter((r) => r.state === 'submit_manager').length;
    const done = matchingPeriod.filter((r) => r.state === 'done').length;

    return { total, draft, sent, submit, submitManager, done };
  }, [reviews, selectedYear, selectedQuarter]);

  // 2. Filter reviews by Year, Quarter, Status & Search
  const filteredReviews = useMemo(() => {
    return reviews.filter((rev) => {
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

  // Quick Action: Send to Employee
  const handleQuickSend = async (reviewId) => {
    try {
      await callOdooKw('quarterly.review', 'send_employee', [[reviewId]]);
      toast.success('Review sent to employee!');
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error(err);
      toast.error('Failed to send review to employee');
    }
  };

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
      {/* TOP CONTROL BAR: Header & New PMS Cycle Button */}
      <div className="bg-[#DDEBF7] rounded-3xl p-5 sm:p-6 shadow-xs border border-slate-200/70 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white text-slate-900 flex items-center justify-center font-bold shrink-0 shadow-2xs">
            <Award size={22} />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 tracking-tight">
              Quarterly Performance Management System (PMS)
            </h3>
            <p className="text-xs text-slate-700 font-medium mt-0.5">
              Appraisal workflow: Dispatch to employees &rarr; Self-evaluations &rarr; Team Leader reviews &rarr; Final HR sign-off
            </p>
          </div>
        </div>

        {/* Action Button: New PMS Review Cycle */}
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={onOpenDispatchModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4E6F1] hover:bg-[#D6EAF8] text-slate-900 text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Plus size={15} />
            <span>+ New PMS Review Cycle</span>
          </button>
        </div>
      </div>

      {/* YEAR & QUARTER MANAGEMENT RIBBON */}
      <div className="bg-[#EDF4F9] rounded-2xl p-4 shadow-2xs border border-[#D6EAF8] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
                    ? 'bg-slate-900 text-white font-bold shadow-xs'
                    : 'bg-white/80 hover:bg-white text-slate-700 font-semibold border border-slate-200/60'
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
                  ? 'bg-slate-900 text-white font-bold shadow-xs'
                  : 'bg-white/80 hover:bg-white text-slate-700 font-semibold border border-slate-200/60'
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
                      ? 'bg-slate-900 text-white font-bold shadow-xs'
                      : 'bg-white/80 hover:bg-white text-slate-700 font-semibold border border-slate-200/60'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* KPI RIBBON: 6 STAGE TELEMETRY with Distinct, Meaningful Pastel Background Colors */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { key: 'all', label: 'Total Reviews', count: stats.total, bg: 'bg-[#D6EAF8]', border: 'border-[#AED6F1]', ring: 'ring-2 ring-sky-600', text: 'text-sky-950' },
          { key: 'draft', label: 'Draft State', count: stats.draft, bg: 'bg-[#DDEBF7]', border: 'border-[#BDD7EE]', ring: 'ring-2 ring-slate-700', text: 'text-slate-900' },
          { key: 'sent', label: 'Sent to Employee', count: stats.sent, bg: 'bg-[#D5F5E3]', border: 'border-[#A9DFBF]', ring: 'ring-2 ring-emerald-600', text: 'text-emerald-950' },
          { key: 'submit', label: 'With Team Leader', count: stats.submit, bg: 'bg-[#FCF3CF]', border: 'border-[#F9E79F]', ring: 'ring-2 ring-amber-600', text: 'text-amber-950' },
          { key: 'submit_manager', label: 'Awaiting HR Sign-off', count: stats.submitManager, bg: 'bg-[#E8DAEF]', border: 'border-[#D2B4DE]', ring: 'ring-2 ring-purple-600', text: 'text-purple-950' },
          { key: 'done', label: 'Marked as Done', count: stats.done, bg: 'bg-[#D1F2EB]', border: 'border-[#A3E4D7]', ring: 'ring-2 ring-teal-600', text: 'text-teal-950' },
        ].map((item) => {
          const isActive = statusFilter === item.key;
          return (
            <div
              key={item.key}
              onClick={() => setStatusFilter(item.key)}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${item.bg} ${item.border} ${
                isActive
                  ? `${item.ring} shadow-sm font-black`
                  : 'hover:shadow-xs'
              }`}
            >
              <span className={`text-[10px] uppercase tracking-wider block font-black ${item.text}`}>
                {item.label}
              </span>
              <div className="text-2xl mt-0.5 font-black text-slate-950">
                {item.count}
              </div>
            </div>
          );
        })}
      </div>

      {/* STATUS FILTER BAR & SEARCH */}
      <div className="bg-[#DDEBF7] rounded-2xl p-3 shadow-2xs border border-[#BDD7EE] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all', label: 'All Reviews' },
            { key: 'draft', label: 'Draft' },
            { key: 'sent', label: 'Sent to Employee' },
            { key: 'submit', label: 'Submitted By Employee' },
            { key: 'submit_manager', label: 'Submitted By Manager' },
            { key: 'done', label: 'Completed (Done)' },
          ].map((pill) => {
            const isSelected = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white font-bold shadow-xs'
                    : 'bg-white/85 hover:bg-white text-slate-800 font-semibold border border-slate-200/80'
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
            placeholder="Search employee or department..."
            className="w-full pl-9 pr-3 py-2 bg-white rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden border border-slate-200 focus:border-[#AED6F1]"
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
                    <div className="max-w-xs mx-auto space-y-2">
                      <Award size={32} className="mx-auto text-slate-400" />
                      <p className="font-bold text-slate-800">No PMS Reviews Found</p>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Try adjusting the quarter, year, or stage filters, or dispatch a new review cycle.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredReviews.map((rev) => {
                  const empName = Array.isArray(rev.name) ? rev.name[1] : rev.name || 'Staff';
                  const dept = Array.isArray(rev.department) ? rev.department[1] : 'Technology';
                  const period = getReviewPeriod(rev);

                  // Lifecycle badge styling
                  let statusBadge = (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                      Draft
                    </span>
                  );

                  if (rev.state === 'sent') {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                        <span>Sent to Employee</span>
                      </span>
                    );
                  } else if (rev.state === 'submit') {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                        <span>Submitted By Employee</span>
                      </span>
                    );
                  } else if (rev.state === 'submit_manager') {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                        <UserCheck size={11} className="text-purple-700" />
                        <span>Submitted By Manager</span>
                      </span>
                    );
                  } else if (rev.state === 'done') {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <CheckCircle2 size={11} className="text-emerald-700" />
                        <span>Done (Completed)</span>
                      </span>
                    );
                  }

                  // Distinct, meaningful stage styling for review row
                  let rowBg = 'bg-white hover:bg-slate-50/80';
                  let avatarBg = 'bg-[#D6EAF8] text-sky-950 border-[#AED6F1]';

                  if (rev.state === 'sent') {
                    rowBg = 'bg-[#D5F5E3]/35 hover:bg-[#D5F5E3]/60';
                    avatarBg = 'bg-[#D5F5E3] text-emerald-950 border-[#A9DFBF]';
                  } else if (rev.state === 'submit') {
                    rowBg = 'bg-[#FCF3CF]/35 hover:bg-[#FCF3CF]/60';
                    avatarBg = 'bg-[#FCF3CF] text-amber-950 border-[#F9E79F]';
                  } else if (rev.state === 'submit_manager') {
                    rowBg = 'bg-[#E8DAEF]/35 hover:bg-[#E8DAEF]/60';
                    avatarBg = 'bg-[#E8DAEF] text-purple-950 border-[#D2B4DE]';
                  } else if (rev.state === 'done') {
                    rowBg = 'bg-[#D1F2EB]/35 hover:bg-[#D1F2EB]/60';
                    avatarBg = 'bg-[#D1F2EB] text-teal-950 border-[#A3E4D7]';
                  } else if (rev.state === 'draft') {
                    rowBg = 'bg-[#DDEBF7]/35 hover:bg-[#DDEBF7]/60';
                    avatarBg = 'bg-[#DDEBF7] text-slate-900 border-[#BDD7EE]';
                  }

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
                          <div className="text-emerald-700 font-semibold">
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
                          {/* Direct Quick Action: Send to Employee */}
                          {rev.state === 'draft' && (
                            <button
                              type="button"
                              onClick={() => handleQuickSend(rev.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#DDEBF7] hover:bg-[#D6EAF8] text-slate-900 font-bold text-xs transition-colors cursor-pointer"
                            >
                              <Send size={12} />
                              <span>Send</span>
                            </button>
                          )}

                          {/* Direct Quick Action: Complete / Mark as Done */}
                          {(rev.state === 'submit' || rev.state === 'submit_manager') && (
                            <button
                              type="button"
                              onClick={() => handleQuickSetDone(rev.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs transition-colors cursor-pointer"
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
