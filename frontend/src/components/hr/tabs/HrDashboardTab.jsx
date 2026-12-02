// src/components/hr/tabs/HrDashboardTab.jsx
// Exclusive HR Dashboard — unified overview of all employee-related metrics, attendance, leaves, onboarding, PMS, tickets, and polls

import React, { useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  ClipboardList,
  CalendarCheck,
  Clock,
  Award,
  LifeBuoy,
  Vote,
  UserPlus,
  Building2,
  ArrowRight,
  Search,
  Check,
  X,
  Sparkles,
} from 'lucide-react';
import { computeTodayWorkforceStatus } from './HrAnalyticsTab';
import {
  getOnboardingRecords,
  getOffboardingRecords,
} from '../../../services/employeeService';
import HrHeroShell from '../HrHeroShell';

export default function HrDashboardTab({
  employees = [],
  currentEmployees = [],
  departments = [],
  attendances = [],
  leaves = [],
  announcements = [],
  appraisals = [],
  hrTickets = [],
  timesheets = [],
  onOpenTab,
  onSelectEmployeeAttendance,
  onApproveLeave,
  onRejectLeave,
  onOpenOnboardModal,
  onOpenPollModal,
  onOpenReview,
  headerTitle = 'HR Operations Hub',
  onSync,
  isLoading = false,
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredDeptId, setHoveredDeptId] = useState(null);

  // Read onboarding & offboarding pipelines cleanly
  const onboardingRecords = useMemo(() => getOnboardingRecords(), []);
  const offboardingRecords = useMemo(() => getOffboardingRecords(), []);

  // Today's live attendance & leave breakdown across active employees
  const todayStats = useMemo(
    () => computeTodayWorkforceStatus(currentEmployees, attendances, leaves),
    [currentEmployees, attendances, leaves]
  );

  // Workforce metrics
  const pastEmployeesCount = Math.max(0, employees.length - currentEmployees.length);
  const pendingLeaves = useMemo(
    () => leaves.filter((l) => l.state === 'confirm'),
    [leaves]
  );
  const openTickets = useMemo(
    () => hrTickets.filter((t) => t.status === 'Open' || t.status === 'In Progress'),
    [hrTickets]
  );
  const activeOnboardingCount = useMemo(
    () => onboardingRecords.filter((o) => o.status !== 'completed').length,
    [onboardingRecords]
  );
  const activeOffboardingCount = useMemo(
    () => offboardingRecords.filter((o) => o.status !== 'completed').length,
    [offboardingRecords]
  );

  // PMS cycle stats (separate sent/dispatched count vs forms received by HR after Employee + Manager submit)
  const pmsStats = useMemo(() => {
    let awaitingSignoff = 0;
    let inProgress = 0;
    let completed = 0;
    const receivedByHr = [];
    appraisals.forEach((r) => {
      if (r.state === 'submit_manager') {
        awaitingSignoff += 1;
        receivedByHr.push(r);
      } else if (r.state === 'done') {
        completed += 1;
        receivedByHr.push(r);
      } else {
        inProgress += 1;
      }
    });
    return {
      total: appraisals.length,
      awaitingSignoff,
      inProgress,
      completed,
      receivedByHr,
    };
  }, [appraisals]);

  // Office Polls count
  const activePollsCount = useMemo(
    () =>
      announcements.filter(
        (a) => a.name?.startsWith('POLL-') || (a.announcement && /Options:\s*/i.test(a.announcement))
      ).length,
    [announcements]
  );

  // Total logged timesheet hours across company
  const totalTimesheetHours = useMemo(
    () => timesheets.reduce((sum, ts) => sum + (Number(ts.unit_amount) || 0), 0),
    [timesheets]
  );

  // Department headcount & live presence map
  const departmentBreakdown = useMemo(() => {
    const presentSet = todayStats.presentTodayIds || new Set();
    const wfhSet = todayStats.wfhTodayIds || new Set();

    const map = new Map();
    (departments || []).forEach((d) => {
      if (d?.name) {
        map.set(d.name, { id: d.id, name: d.name, total: 0, present: 0, wfh: 0 });
      }
    });

    (currentEmployees || []).forEach((emp) => {
      const deptName = Array.isArray(emp.department_id)
        ? emp.department_id[1]
        : emp.department || 'Unassigned';
      if (!map.has(deptName)) {
        map.set(deptName, { id: deptName, name: deptName, total: 0, present: 0, wfh: 0 });
      }
      const entry = map.get(deptName);
      entry.total += 1;
      const eid = Number(emp.id);
      if (presentSet.has(eid)) entry.present += 1;
      else if (wfhSet.has(eid)) entry.wfh += 1;
    });

    return Array.from(map.values())
      .filter((d) => d.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [departments, currentEmployees, todayStats]);

  // Unified live employee rows for the today roster inspector
  const employeePulseRows = useMemo(() => {
    const presentMap = new Map((todayStats.presentEmployees || []).map((e) => [Number(e.id), e]));
    const wfhMap = new Map((todayStats.wfhEmployees || []).map((e) => [Number(e.id), e]));
    const leaveMap = new Map((todayStats.onLeaveEmployees || []).map((e) => [Number(e.id), e]));

    return (currentEmployees || [])
      .map((emp) => {
        const eid = Number(emp.id);
        let statusKey = 'not_present';
        let statusLabel = 'Not Present';
        let statusDetail = 'No check-in today';

        if (presentMap.has(eid)) {
          const item = presentMap.get(eid);
          const att = item.todayAttendance;
          statusKey = 'present';
          statusLabel = att && !att.check_out ? 'Present (Active)' : 'Present';
          const checkTime = att?.check_in ? att.check_in.split(' ')[1]?.slice(0, 5) : '';
          statusDetail = checkTime ? `In at ${checkTime}` : 'Checked in today';
        } else if (wfhMap.has(eid)) {
          const item = wfhMap.get(eid);
          statusKey = 'wfh';
          statusLabel = 'WFH';
          statusDetail = item.todayLeave?.leaveType || 'Remote shift';
        } else if (leaveMap.has(eid)) {
          const item = leaveMap.get(eid);
          statusKey = 'leave';
          statusLabel = 'On Leave';
          statusDetail = item.todayLeave?.leaveType || 'Approved leave';
        }

        const deptName = Array.isArray(emp.department_id)
          ? emp.department_id[1]
          : emp.department || 'General';

        return {
          ...emp,
          deptName,
          statusKey,
          statusLabel,
          statusDetail,
        };
      })
      .filter((row) => {
        if (statusFilter !== 'ALL' && row.statusKey !== statusFilter) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          (row.name || '').toLowerCase().includes(q) ||
          (row.job_title || '').toLowerCase().includes(q) ||
          row.deptName.toLowerCase().includes(q)
        );
      });
  }, [currentEmployees, todayStats, statusFilter, searchQuery]);

  const totalActionCount = pendingLeaves.length + openTickets.length + activeOnboardingCount;
  const activeHeadcountPct =
    employees.length > 0 ? Math.round((currentEmployees.length / employees.length) * 100) : 100;
  const presentPct =
    currentEmployees.length > 0
      ? Math.min(100, Math.round(((todayStats.presentTodayCount + todayStats.wfhTodayCount) / currentEmployees.length) * 100))
      : 0;
  const absentOrLeavePct =
    currentEmployees.length > 0
      ? Math.min(100, Math.round(((todayStats.onLeaveTodayCount + todayStats.notPresentTodayCount) / currentEmployees.length) * 100))
      : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Row 1: Header + 4 White Workforce KPI Cards inside ONE Orange Hero Container */}
      <HrHeroShell title={headerTitle} onSync={onSync} isLoading={isLoading}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onOpenTab?.('employees')}
          className="bg-white rounded-2xl border border-orange-200/80 hover:border-orange-300 p-5 shadow-2xs text-left transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-orange-700">
                Active Workforce
              </span>
              <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                <Users size={16} />
              </div>
            </div>
            <div className="text-3xl font-black text-slate-900 tracking-tight">
              {currentEmployees.length}
              <span className="text-xs font-bold text-slate-500 ml-1.5">Current Staff</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              {pastEmployeesCount} past / archived • {departments.length} departments
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div className="bg-orange-500 h-full rounded-full" style={{ width: `${activeHeadcountPct}%` }} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenTab?.('attendance')}
          className="bg-white rounded-2xl border border-orange-200/80 hover:border-orange-300 p-5 shadow-2xs text-left transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-orange-700 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                Present Today
              </span>
              <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                <UserCheck size={16} />
              </div>
            </div>
            <div className="text-3xl font-black text-slate-900 tracking-tight">
              {todayStats.presentTodayCount}
              <span className="text-xs font-bold text-slate-500 ml-1.5">
                • {todayStats.wfhTodayCount} WFH
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              {presentPct}% workforce checked in or remote
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div className="bg-orange-500 h-full rounded-full" style={{ width: `${presentPct}%` }} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenTab?.('analytics')}
          className="bg-white rounded-2xl border border-orange-200/80 hover:border-orange-300 p-5 shadow-2xs text-left transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-orange-700">
                Leave &amp; Not Present
              </span>
              <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                <UserX size={16} />
              </div>
            </div>
            <div className="text-3xl font-black text-slate-900 tracking-tight">
              {todayStats.notPresentTodayCount}
              <span className="text-xs font-bold text-slate-500 ml-1.5">
                Not Present • {todayStats.onLeaveTodayCount} On Leave
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              {absentOrLeavePct}% away today
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div className="bg-orange-500 h-full rounded-full" style={{ width: `${absentOrLeavePct}%` }} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenTab?.(pendingLeaves.length > 0 ? 'leaves' : 'tickets')}
          className="bg-white rounded-2xl border border-orange-200/80 hover:border-orange-300 p-5 shadow-2xs text-left transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-orange-700">
                Pending HR Queue
              </span>
              <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                <ClipboardList size={16} />
              </div>
            </div>
            <div className="text-3xl font-black text-slate-900 tracking-tight">
              {totalActionCount}
              <span className="text-xs font-bold text-slate-500 ml-1.5">Items</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              {pendingLeaves.length} leaves • {openTickets.length} tickets • {activeOnboardingCount} onboard
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div
              className="bg-orange-500 h-full rounded-full"
              style={{ width: `${Math.min(100, totalActionCount * 12)}%` }}
            />
          </div>
        </button>
        </div>
      </HrHeroShell>

      {/* Row 2: Live Employee Pulse Today + Department Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Live Employee Attendance & Status Directory (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                <Clock size={16} />
              </div>
              <h2 className="text-sm font-bold text-slate-900">Employees Live Status</h2>
            </div>

            <button
              type="button"
              onClick={() => onOpenTab?.('attendance')}
              className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer shrink-0"
            >
              <span>Full Attendance</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {/* Filter Pills & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 my-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'ALL', label: `All (${currentEmployees.length})` },
                { id: 'present', label: `Present (${todayStats.presentTodayCount})` },
                { id: 'wfh', label: `WFH (${todayStats.wfhTodayCount})` },
                { id: 'leave', label: `On Leave (${todayStats.onLeaveTodayCount})` },
                { id: 'not_present', label: `Not Present (${todayStats.notPresentTodayCount})` },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    statusFilter === pill.id
                      ? 'bg-orange-600 text-white shadow-2xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-orange-50 hover:text-orange-700 border border-slate-200/80'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[180px]">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter staff or dept..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:bg-white focus:border-orange-400"
              />
            </div>
          </div>

          {/* Scrollable Employee List */}
          <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto pr-1">
            {employeePulseRows.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No employees match the selected filter.
              </div>
            ) : (
              employeePulseRows.map((emp) => {
                const pillStyle =
                  emp.statusKey === 'present'
                    ? 'bg-orange-50 text-orange-700 border-orange-200'
                    : emp.statusKey === 'wfh'
                    ? 'bg-orange-50 text-orange-700 border-orange-200'
                    : emp.statusKey === 'leave'
                    ? 'bg-orange-50 text-orange-800 border-orange-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200';

                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => onSelectEmployeeAttendance?.(emp.id)}
                    className="w-full py-3.5 px-3 hover:bg-orange-50/40 rounded-xl transition-colors flex items-center justify-between gap-3.5 text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 font-bold text-xs flex items-center justify-center shrink-0">
                        {(emp.name || 'EM').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate group-hover:text-orange-700">
                          {emp.name}
                        </div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">
                          {emp.job_title || emp.roleLabel || 'Team Member'} • {emp.deptName}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${pillStyle}`}>
                        {emp.statusLabel}
                      </span>
                      <div className="text-[11px] text-slate-400 font-medium mt-1">
                        {emp.statusDetail}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Departments & Timesheet Utilization (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                  <Building2 size={16} />
                </div>
                <h2 className="text-sm font-bold text-slate-900">Department Headcount</h2>
              </div>

              <button
                type="button"
                onClick={() => onOpenTab?.('analytics')}
                className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer shrink-0"
              >
                <span>Analytics</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {departmentBreakdown.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 mt-4">
                No department records available.
              </div>
            ) : (
              (() => {
                const PIE_COLORS = [
                  '#F97316',
                  '#6366F1',
                  '#10B981',
                  '#0EA5E9',
                  '#EC4899',
                  '#F59E0B',
                  '#8B5CF6',
                  '#14B8A6',
                ];
                const totalStaff = departmentBreakdown.reduce((acc, d) => acc + (d.total || 0), 0) || 1;
                const totalPresent = departmentBreakdown.reduce((acc, d) => acc + (d.present || 0) + (d.wfh || 0), 0);
                const radius = 78;
                const circumference = 2 * Math.PI * radius;
                let cumulativeLen = 0;

                const slices = departmentBreakdown.map((dept, idx) => {
                  const activeToday = (dept.present || 0) + (dept.wfh || 0);
                  const ratio = (dept.total || 0) / totalStaff;
                  const pct = Math.round(ratio * 100);
                  const arcLen = ratio * circumference;
                  const dashOffset = -cumulativeLen;
                  cumulativeLen += arcLen;
                  return {
                    ...dept,
                    activeToday,
                    pct,
                    color: PIE_COLORS[idx % PIE_COLORS.length],
                    arcLen,
                    dashOffset,
                  };
                });

                const hoveredSlice = slices.find((s) => s.id === hoveredDeptId) || null;

                return (
                  <div className="mt-5 mb-2 flex flex-col items-center gap-4">
                    {/* Large Interactive SVG Donut Pie Chart */}
                    <div className="relative w-64 h-64 flex items-center justify-center">
                      <svg viewBox="0 0 220 220" className="w-64 h-64 -rotate-90 overflow-visible">
                        <circle
                          cx="110"
                          cy="110"
                          r={radius}
                          fill="none"
                          stroke="#F1F5F9"
                          strokeWidth="36"
                        />
                        {slices.map((s) => {
                          const isHovered = hoveredDeptId === s.id;
                          const isDimmed = hoveredDeptId !== null && !isHovered;
                          return (
                            <circle
                              key={s.id}
                              cx="110"
                              cy="110"
                              r={radius}
                              fill="none"
                              stroke={s.color}
                              strokeWidth={isHovered ? 44 : 36}
                              strokeDasharray={`${s.arcLen} ${circumference}`}
                              strokeDashoffset={s.dashOffset}
                              className="cursor-pointer transition-all duration-200"
                              style={{ opacity: isDimmed ? 0.35 : 1 }}
                              onMouseEnter={() => setHoveredDeptId(s.id)}
                              onMouseLeave={() => setHoveredDeptId(null)}
                            >
                              <title>{`${s.name}: ${s.activeToday}/${s.total} present (${s.pct}%)`}</title>
                            </circle>
                          );
                        })}
                      </svg>

                      {/* Center Summary / Hovered Department Info */}
                      <div className="absolute w-32 h-32 rounded-full bg-white border border-slate-100 shadow-2xs flex flex-col items-center justify-center text-center px-3 pointer-events-none">
                        {hoveredSlice ? (
                          <>
                            <span
                              className="text-xs font-black leading-tight line-clamp-2"
                              style={{ color: hoveredSlice.color }}
                            >
                              {hoveredSlice.name}
                            </span>
                            <span className="text-sm font-black text-slate-900 mt-1">
                              {hoveredSlice.activeToday}/{hoveredSlice.total}
                            </span>
                            <span className="text-[11px] font-bold text-slate-500">
                              {hoveredSlice.pct}% share
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-2xl font-black text-slate-900 leading-none">
                              {totalPresent}/{totalStaff}
                            </span>
                            <span className="text-[11px] font-bold text-slate-500 mt-1">
                              Present
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Hover Pill Indicator */}
                    <div className="min-h-[28px] flex items-center justify-center">
                      {hoveredSlice ? (
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold shadow-xs">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: hoveredSlice.color }}
                          />
                          <span>{hoveredSlice.name}</span>
                          <span className="text-slate-300">
                            • {hoveredSlice.activeToday}/{hoveredSlice.total} present ({hoveredSlice.pct}%)
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">
                          Hover over a slice to see department details
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()
            )}
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Logged Team Timesheets</span>
            <span className="font-black text-orange-700 bg-orange-50 border border-orange-200 px-2.5 py-1 rounded-lg">
              {totalTimesheetHours.toFixed(1)} hrs total
            </span>
          </div>
        </div>
      </div>

      {/* Row 3: Pending Leave Approvals, Lifecycle & PMS, Support Tickets & Polls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Col 1: Leave & WFH Requests */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                  <CalendarCheck size={16} />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Leave &amp; WFH Queue</h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenTab?.('leaves')}
                className="text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer flex items-center gap-1"
              >
                <span>Manage</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="space-y-3 mt-4">
              {pendingLeaves.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No pending requests.
                </div>
              ) : (
                pendingLeaves.slice(0, 4).map((lv) => {
                  const empName = Array.isArray(lv.employee_id) ? lv.employee_id[1] : 'Employee';
                  const leaveType = Array.isArray(lv.holiday_status_id)
                    ? lv.holiday_status_id[1]
                    : lv.name || 'Time Off';
                  const fromDate = (lv.request_date_from || lv.date_from || '').split(' ')[0];
                  return (
                    <div
                      key={lv.id}
                      className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{empName}</div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {leaveType} • {fromDate} ({lv.number_of_days || 1}d)
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onApproveLeave?.(lv.id, empName, leaveType)}
                          title="Approve request"
                          className="w-7 h-7 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Check size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectLeave?.(lv.id, empName, leaveType)}
                          title="Decline request"
                          className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-orange-50 text-slate-700 border border-slate-200 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Showing {Math.min(4, pendingLeaves.length)} of {pendingLeaves.length}</span>
            <span className="font-bold text-slate-800">{pendingLeaves.length} pending</span>
          </div>
        </div>

        {/* Col 2: Onboarding, Offboarding & PMS Appraisals */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                  <Award size={16} />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Lifecycle &amp; PMS Reviews</h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenTab?.('pms')}
                className="text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer flex items-center gap-1"
              >
                <span>Open PMS</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="text-[10px] font-bold uppercase text-orange-700">Onboarding</div>
                <div className="text-xl font-black text-slate-900 mt-0.5">{onboardingRecords.length}</div>
                <div className="text-[10px] text-slate-500">{activeOnboardingCount} in progress</div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="text-[10px] font-bold uppercase text-orange-700">Offboarding</div>
                <div className="text-xl font-black text-slate-900 mt-0.5">{offboardingRecords.length}</div>
                <div className="text-[10px] text-slate-500">{activeOffboardingCount} in clearance</div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="text-[10px] font-bold uppercase text-orange-700">PMS Sent</div>
                <div className="text-xl font-black text-slate-900 mt-0.5">{pmsStats.total}</div>
                <div className="text-[10px] text-slate-500">{pmsStats.inProgress} awaiting emp/mgr</div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="text-[10px] font-bold uppercase text-orange-700">Received by HR</div>
                <div className="text-xl font-black text-slate-900 mt-0.5">{pmsStats.receivedByHr.length}</div>
                <div className="text-[10px] text-slate-500">
                  {pmsStats.awaitingSignoff} pending • {pmsStats.completed} done
                </div>
              </div>
            </div>

            {pmsStats.receivedByHr.length > 0 ? (
              <div className="mt-3 space-y-1.5">
                {pmsStats.receivedByHr.slice(0, 2).map((rev) => {
                  const empName = Array.isArray(rev.name) ? rev.name[1] : rev.name || 'Employee';
                  const deptName = Array.isArray(rev.department) ? rev.department[1] : rev.department || 'General';
                  return (
                    <button
                      key={rev.id}
                      type="button"
                      onClick={() => {
                        onOpenTab?.('pms');
                        onOpenReview?.(rev.id);
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-white hover:bg-orange-50/50 border border-slate-200 flex items-center justify-between text-left cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{empName}</div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {rev.quarter_name ? `Q${rev.quarter_name}` : 'Quarterly Appraisal'} • {deptName}
                        </div>
                      </div>
                      <Sparkles size={13} className="text-orange-500 shrink-0" />
                    </button>
                  );
                })}
              </div>
            ) : pmsStats.total > 0 ? (
              <div className="mt-3 px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-semibold text-slate-700">
                Sent to <span className="font-black text-orange-700">{pmsStats.total}</span>{' '}
                {pmsStats.total === 1 ? 'employee' : 'employees'} • {pmsStats.inProgress} pending
              </div>
            ) : null}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenOnboardModal?.()}
              className="flex-1 py-2 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
            >
              <UserPlus size={13} />
              <span>Onboard Hire</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab?.('onboarding')}
              className="py-2 px-3 rounded-xl bg-slate-50 hover:bg-orange-50 text-slate-700 hover:text-orange-700 border border-slate-200 text-xs font-bold cursor-pointer transition-colors"
            >
              Pipeline
            </button>
          </div>
        </div>

        {/* Col 3: HR Support Tickets, Polls & Employee Roster */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                  <LifeBuoy size={16} />
                </div>
                <h3 className="text-sm font-bold text-slate-900">HR Tickets &amp; Polls</h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenTab?.('tickets')}
                className="text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer flex items-center gap-1"
              >
                <span>Support Queue</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="space-y-2.5 mt-4">
              {openTickets.length === 0 ? (
                <div className="py-5 text-center text-xs text-slate-400">
                  No open HR tickets.
                </div>
              ) : (
                openTickets.slice(0, 3).map((tk) => (
                  <button
                    key={tk.id}
                    type="button"
                    onClick={() => onOpenTab?.('tickets')}
                    className="w-full p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{tk.subject}</div>
                      <div className="text-[10px] text-slate-500 truncate mt-0.5">
                        {tk.requester || 'Employee'} • {tk.category || 'HR'}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200 shrink-0">
                      {tk.status}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="mt-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Vote size={15} className="text-orange-600" />
                <div className="text-xs font-bold text-slate-900">{activePollsCount} Active Polls</div>
              </div>
              <button
                type="button"
                onClick={() => onOpenPollModal?.()}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-bold cursor-pointer transition-colors"
              >
                + New Poll
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenTab?.('employees')}
              className="flex-1 py-2 px-3 rounded-xl bg-slate-50 hover:bg-orange-50 text-slate-700 hover:text-orange-700 border border-slate-200 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
            >
              <Users size={13} />
              <span>Current &amp; Past Roster ({employees.length})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
