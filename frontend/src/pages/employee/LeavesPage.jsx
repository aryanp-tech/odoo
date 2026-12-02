// src/pages/employee/LeavesPage.jsx
// Leaves & Time Off page with View Switcher: Time Off Requests & Calendar View

import React, { useState, useEffect } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import LeavesCalendarView from '../../components/employee/LeavesCalendarView';
import ApplyLeaveModal from '../../components/employee/ApplyLeaveModal';
import { callOdooKw, getEffectiveEmployeeId } from '../../services/api/apiSlice';
import { getStoredSession } from '../../services/authService';
import {
  Calendar as CalendarIcon,
  Plus,
  Table,
  Home,
  HeartPulse,
  Sparkles,
} from 'lucide-react';

export default function LeavesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('table');

  const user = getStoredSession();

  // Monthly leaves taken & requests from Odoo backend
  const [quotas, setQuotas] = useState([]);
  const [leaveHistory, setLeaveHistory] = useState([]);

  const loadLeavesData = async () => {
    try {
      const empId = await getEffectiveEmployeeId();

      // Fetch allocations and leaves live from Odoo
      const [allocations, leaves] = await Promise.all([
        callOdooKw(
          'hr.leave.allocation',
          'search_read',
          [[['employee_id', '=', empId], ['state', '=', 'validate']]],
          { fields: ['name', 'holiday_status_id', 'number_of_days'] }
        ).catch(() => []),
        callOdooKw('hr.leave', 'search_read', [[['employee_id', '=', empId]]], {
          fields: ['id', 'holiday_status_id', 'number_of_days', 'request_date_from', 'request_date_to', 'state', 'name', 'notes'],
          order: 'create_date desc',
        }).catch(() => []),
      ]);

      let casualAllotted = 0;
      let sickAllotted = 0;
      let wfhAllotted = 0;
      (Array.isArray(allocations) ? allocations : []).forEach((alloc) => {
        const name = (alloc.holiday_status_id?.[1] || alloc.name || '').toLowerCase();
        const days = Number(alloc.number_of_days) || 0;
        if (name.includes('wfh') || name.includes('work from home') || name.includes('remote')) {
          wfhAllotted += days;
        } else if (name.includes('sick')) {
          sickAllotted += days;
        } else {
          casualAllotted += days;
        }
      });
      if (casualAllotted === 0) casualAllotted = 3;
      if (sickAllotted === 0) sickAllotted = 3;
      if (wfhAllotted === 0) wfhAllotted = 6;

      let paidUsed = 0;
      let sickUsed = 0;
      let wfhUsed = 0;
      (Array.isArray(leaves) ? leaves : []).forEach((l) => {
        const tname = (l.holiday_status_id ? l.holiday_status_id[1] : '').toLowerCase();
        if (l.state === 'validate' || l.state === 'validate1' || l.state === 'confirm') {
          const days = Number(l.number_of_days) || 0;
          if (days <= 0) return;
          if (tname.includes('wfh') || tname.includes('work from home') || tname.includes('remote') || tname.includes('compensatory')) {
            wfhUsed += days;
          } else if (tname.includes('sick')) {
            sickUsed += days;
          } else {
            paidUsed += days;
          }
        }
      });

      const casualLeft = Math.max(0, casualAllotted - paidUsed);
      const sickLeft = Math.max(0, sickAllotted - sickUsed);
      const wfhLeft = Math.max(0, wfhAllotted - wfhUsed);

      const quotaCards = [
        {
          id: 'paid',
          title: 'Casual Leave',
          left: casualLeft,
          allotted: casualAllotted,
          used: paidUsed,
          cardBg: 'bg-white border-slate-200/90',
          accentColor: 'text-slate-700',
          fractionColor: 'text-slate-900',
          icon: Sparkles,
          iconBg: 'bg-orange-50 text-orange-600 border border-orange-100',
          progressPct: casualAllotted > 0 ? Math.min(100, Math.round((casualLeft / casualAllotted) * 100)) : 0,
          progressColor: 'bg-orange-500',
        },
        {
          id: 'sick',
          title: 'Sick Leave',
          left: sickLeft,
          allotted: sickAllotted,
          used: sickUsed,
          cardBg: 'bg-white border-slate-200/90',
          accentColor: 'text-slate-700',
          fractionColor: 'text-slate-900',
          icon: HeartPulse,
          iconBg: 'bg-orange-50 text-orange-600 border border-orange-100',
          progressPct: sickAllotted > 0 ? Math.min(100, Math.round((sickLeft / sickAllotted) * 100)) : 0,
          progressColor: 'bg-orange-500',
        },
        {
          id: 'wfh',
          title: 'Work From Home (WFH)',
          left: wfhLeft,
          allotted: wfhAllotted,
          used: wfhUsed,
          cardBg: 'bg-white border-slate-200/90',
          accentColor: 'text-slate-700',
          fractionColor: 'text-slate-900',
          icon: Home,
          iconBg: 'bg-orange-50 text-orange-600 border border-orange-100',
          progressPct: wfhAllotted > 0 ? Math.min(100, Math.round((wfhLeft / wfhAllotted) * 100)) : 0,
          progressColor: 'bg-orange-500',
        },
      ];
      setQuotas(quotaCards);

      // Build live request history
      const formattedHistory = leaves.map((l) => {
        const typeName = l.holiday_status_id ? l.holiday_status_id[1] : 'Time Off';
        const start = l.request_date_from ? new Date(l.request_date_from).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : '';
        const end = l.request_date_to ? new Date(l.request_date_to).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : '';
        const dateRange = start === end || !end ? start : `${start} - ${end}`;
        const statusLabel =
          l.state === 'validate'
            ? 'Approved'
            : l.state === 'validate1'
            ? 'PM/TL Approved (Pending HR)'
            : l.state === 'refuse'
            ? 'Rejected'
            : 'Pending';

        return {
          id: String(l.id),
          title: l.name || l.notes || `${typeName} Request`,
          type: typeName,
          dateRange: dateRange || '2026',
          rawDateFrom: l.request_date_from || (l.date_from ? l.date_from.split(' ')[0] : ''),
          rawDateTo: l.request_date_to || (l.date_to ? l.date_to.split(' ')[0] : ''),
          days: Number(l.number_of_days) || 1.0,
          status: statusLabel,
          state: l.state,
        };
      });
      setLeaveHistory(formattedHistory);
    } catch (err) {
      console.warn('Failed to load live leaves from Odoo:', err);
    }
  };

  useEffect(() => {
    loadLeavesData();
  }, []);

  // Helper for pristine status badges with colored indicator dot and crisp border
  const renderStatusPill = (status, align = 'start') => {
    const isApproved = status === 'Approved' || status === 'Fully Approved';
    const isRejected = status === 'Rejected';

    return (
      <div className={`flex ${align === 'end' ? 'justify-end' : 'justify-start'}`}>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 border shadow-2xs leading-none ${
            isApproved
              ? 'bg-orange-50 text-orange-800 border-orange-300'
              : isRejected
              ? 'bg-slate-100 text-slate-800 border-slate-300'
              : 'bg-orange-50 text-orange-800 border-orange-300'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              isApproved
                ? 'bg-orange-500'
                : isRejected
                ? 'bg-slate-500'
                : 'bg-orange-500'
            }`}
          />
          <span>{status}</span>
        </span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex text-slate-800">
      {/* 1. Sidebar Navigation */}
      <Sidebar activeTab="leaves" />

      {/* 2. Main Content */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <TopNavbar user={user} />

        <main className="flex-1 p-4 md:p-5 overflow-y-auto">
          <div className="max-w-[1360px] mx-auto space-y-4">
            {/* Hero Wrapper (#FDF1E6 Main Component) */}
            <div className="bg-[#FDF1E6] rounded-3xl border border-[#F5D5B8] p-5 sm:p-6 space-y-4 shadow-xs">
              {/* Header: Title, View Switcher Buttons & Request Action */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  Leaves &amp; Time Off
                </h1>
              </div>

              <div className="flex items-center gap-3">
                {/* View Switcher Buttons (Requests & Calendar) */}
                <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setActiveTab('table')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      activeTab === 'table'
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Table size={14} />
                    <span>Time Off Requests</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('calendar')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      activeTab === 'calendar'
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <CalendarIcon size={14} />
                    <span>Calendar View</span>
                  </button>
                </div>

                {/* Request Button */}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 shadow-xs shadow-orange-500/20 transition-all cursor-pointer"
                >
                  <Plus size={15} strokeWidth={2.5} />
                  <span>Request Time Off</span>
                </button>
              </div>
            </div>

            {/* Top 3 Quota Cards (Sleek & Compact) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {quotas.map((q) => {
                const Icon = q.icon;
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-4 shadow-xs transition-all flex flex-col justify-between ${q.cardBg}`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                        <div className="flex items-center gap-2">
                          <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${q.iconBg}`}>
                            <Icon size={13} />
                          </div>
                          <span className={`text-[11px] font-bold uppercase tracking-wider ${q.accentColor}`}>
                            {q.title}
                          </span>
                        </div>
                      </div>

                      {/* Balance Display: Available / Allotted */}
                      <div className="flex items-baseline justify-between gap-2 my-1">
                        <div className="flex items-baseline gap-1">
                          <span className={`text-2xl font-black tracking-tight ${q.fractionColor}`}>
                            {q.left}
                          </span>
                          <span className="text-xs font-bold text-slate-400">
                            / {q.allotted} {q.allotted === 1 ? 'Day' : 'Days'}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-orange-600">
                          {q.used} used
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-2.5">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${q.progressColor}`}
                        style={{ width: `${q.progressPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            </div>

            {/* Tab 1: Time Off Requests Table */}
            {activeTab === 'table' && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                      <Table size={15} />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight leading-tight">
                      My Time Off Requests
                    </h3>
                  </div>

                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 shadow-2xs">
                    {leaveHistory.length} Total
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs bg-white">
                  <table className="w-full text-left text-xs whitespace-nowrap min-w-[700px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50/80">
                        <th className="py-3.5 px-4 font-bold">Request Title</th>
                        <th className="py-3.5 px-4 font-bold">Type</th>
                        <th className="py-3.5 px-4 font-bold">Scheduled Date</th>
                        <th className="py-3.5 px-4 font-bold">Duration</th>
                        <th className="py-3.5 px-4 font-bold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium bg-white">
                      {leaveHistory.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-slate-400">
                            <CalendarIcon size={28} className="mx-auto mb-2 text-slate-300" />
                            <p className="font-semibold text-slate-600 text-sm">No Time Off Requests Found</p>
                            <p className="text-xs text-slate-400 mt-0.5">
                              No leave applications have been submitted to Odoo yet. Click "Request Time Off" to apply.
                            </p>
                          </td>
                        </tr>
                      ) : (
                        leaveHistory.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-4 font-bold text-slate-900 max-w-sm truncate">
                              {item.title}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {(() => {
                                const tLower = (item.type || '').toLowerCase();
                                const isWfh = tLower.includes('wfh') || tLower.includes('home');
                                const isSick = tLower.includes('sick');
                                return (
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shadow-2xs ${
                                      isWfh
                                        ? 'bg-orange-50 text-orange-700 border-orange-200'
                                        : isSick
                                        ? 'bg-slate-100 text-slate-700 border-slate-200'
                                        : 'bg-orange-50 text-orange-800 border-orange-200'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                        isWfh
                                          ? 'bg-orange-500'
                                          : isSick
                                          ? 'bg-slate-600'
                                          : 'bg-orange-500'
                                      }`}
                                    />
                                    {item.type}
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 font-medium whitespace-nowrap">
                              {item.dateRange}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-800 whitespace-nowrap">
                              {item.days} Day{item.days > 1 ? 's' : ''}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              {renderStatusPill(item.status, 'end')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 2: Monthly Leaves & Holidays Calendar */}
            {activeTab === 'calendar' && (
              <div>
                <LeavesCalendarView leaves={leaveHistory} onRequestLeave={() => setIsModalOpen(true)} />
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Interactive Apply Leave Modal */}
      <ApplyLeaveModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          loadLeavesData();
        }}
        onSuccess={loadLeavesData}
      />
    </div>
  );
}
