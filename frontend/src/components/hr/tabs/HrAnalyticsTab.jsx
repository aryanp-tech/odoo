// src/components/hr/tabs/HrAnalyticsTab.jsx
// HR Workforce Analytics: Clickable Live Daily Availability KPIs + Interactive Department Headcount Pie Chart + Individual Employee Status Lists

import React, { useState, useMemo } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  Home,
  CalendarOff,
  Building2,
  Briefcase,
  PieChart,
  Mail,
} from 'lucide-react';
import HrHeroShell from '../HrHeroShell';

const PIE_COLORS = [
  '#F28C28', // Company Orange
  '#FFAD66', // Light Orange
  '#0F172A', // Charcoal Slate
  '#475569', // Slate 600
  '#FFAD66', // Peach Accent
  '#64748B', // Slate 500
  '#F28C28', // Vibrant Orange
  '#94A3B8', // Slate 400
];

export function computeTodayWorkforceStatus(employees = [], attendances = [], leaves = []) {
  const nowDt = new Date();
  const todayStr = `${nowDt.getFullYear()}-${String(nowDt.getMonth() + 1).padStart(2, '0')}-${String(
    nowDt.getDate()
  ).padStart(2, '0')}`;
  const activeEmpIds = new Set(employees.map((e) => Number(e.id)));
  const empMap = new Map(employees.map((e) => [Number(e.id), e]));

  const presentTodayIds = new Set();
  const latestAttByEmp = new Map();

  (attendances || []).forEach((att) => {
    if (att.is_auto_absent || att.is_leave) return;
    const empId = Number(Array.isArray(att.employee_id) ? att.employee_id[0] : att.employee_id);
    if (!empId || (activeEmpIds.size > 0 && !activeEmpIds.has(empId))) return;

    let checkDate = att.check_in ? att.check_in.split(' ')[0] : '';
    if (att.check_in) {
      const cin = new Date(att.check_in.replace(' ', 'T') + 'Z');
      if (!Number.isNaN(cin.getTime())) {
        checkDate = `${cin.getFullYear()}-${String(cin.getMonth() + 1).padStart(2, '0')}-${String(
          cin.getDate()
        ).padStart(2, '0')}`;
      }
    }
    if (!att.check_out || checkDate === todayStr) {
      presentTodayIds.add(empId);
      if (!latestAttByEmp.has(empId)) latestAttByEmp.set(empId, att);
    }
  });

  const wfhTodayIds = new Set();
  const onLeaveTodayIds = new Set();
  const leaveInfoByEmp = new Map();

  (leaves || []).forEach((lv) => {
    if (lv.state !== 'validate' && lv.state !== 'validate1') return;
    const empId = Number(Array.isArray(lv.employee_id) ? lv.employee_id[0] : lv.employee_id);
    if (!empId || (activeEmpIds.size > 0 && !activeEmpIds.has(empId))) return;
    if (presentTodayIds.has(empId)) return;

    const fromDate = (lv.request_date_from || lv.date_from || '').split(' ')[0];
    const toDate = (lv.request_date_to || lv.date_to || '').split(' ')[0];
    if (!fromDate || !toDate) return;

    if (todayStr >= fromDate && todayStr <= toDate) {
      const leaveType = Array.isArray(lv.holiday_status_id) ? lv.holiday_status_id[1] : (lv.name || 'Leave');
      const lower = leaveType.toLowerCase();
      leaveInfoByEmp.set(empId, { leaveType, fromDate, toDate });
      if (lower.includes('wfh') || lower.includes('home') || lower.includes('remote')) {
        wfhTodayIds.add(empId);
      } else {
        onLeaveTodayIds.add(empId);
      }
    }
  });

  employees.forEach((emp) => {
    const eid = Number(emp.id);
    if (
      (emp.workingType || '').toLowerCase() === 'wfh' &&
      !presentTodayIds.has(eid) &&
      !onLeaveTodayIds.has(eid)
    ) {
      wfhTodayIds.add(eid);
    }
  });

  const notPresentTodayIds = new Set();
  employees.forEach((emp) => {
    const eid = Number(emp.id);
    if (eid && !presentTodayIds.has(eid) && !wfhTodayIds.has(eid) && !onLeaveTodayIds.has(eid)) {
      notPresentTodayIds.add(eid);
    }
  });

  const toList = (idSet) =>
    Array.from(idSet)
      .map((id) => {
        const emp = empMap.get(id);
        if (!emp) return null;
        return {
          ...emp,
          todayAttendance: latestAttByEmp.get(id) || null,
          todayLeave: leaveInfoByEmp.get(id) || null,
        };
      })
      .filter(Boolean);

  return {
    todayStr,
    totalCount: employees.length,
    presentTodayCount: presentTodayIds.size,
    wfhTodayCount: wfhTodayIds.size,
    onLeaveTodayCount: onLeaveTodayIds.size,
    notPresentTodayCount: notPresentTodayIds.size,
    presentTodayIds,
    wfhTodayIds,
    onLeaveTodayIds,
    notPresentTodayIds,
    presentEmployees: toList(presentTodayIds),
    wfhEmployees: toList(wfhTodayIds),
    onLeaveEmployees: toList(onLeaveTodayIds),
    notPresentEmployees: toList(notPresentTodayIds),
  };
}

export default function HrAnalyticsTab({
  employees = [],
  attendances = [],
  leaves = [],
  projects = [],
  departments = [],
  headerTitle,
  onSync,
  isLoading = false,
}) {
  const [selectedDeptName, setSelectedDeptName] = useState(null);
  const [activeStatusKey, setActiveStatusKey] = useState('present'); // 'present' | 'wfh' | 'leave' | 'not_present'

  // 1. Today's Live Operational Headcount Status
  const todayStats = useMemo(
    () => computeTodayWorkforceStatus(employees, attendances, leaves),
    [employees, attendances, leaves]
  );

  // 2. Department Breakdown + SVG/Conic Pie Slices
  const deptAnalytics = useMemo(() => {
    const map = new Map();

    (departments || []).forEach((d) => {
      if (d?.name) map.set(d.name, []);
    });

    employees.forEach((emp) => {
      const dName = Array.isArray(emp.department_id)
        ? emp.department_id[1]
        : (emp.department || 'Latitude Techno Labs');
      if (!map.has(dName)) map.set(dName, []);
      map.get(dName).push(emp);
    });

    const entries = Array.from(map.entries())
      .map(([name, members], idx) => ({
        name,
        count: members.length,
        members,
        color: PIE_COLORS[idx % PIE_COLORS.length],
      }))
      .filter((d) => d.count > 0)
      .sort((a, b) => b.count - a.count);

    const total = entries.reduce((acc, e) => acc + e.count, 0) || 1;
    let cumulative = 0;

    const slices = entries.map((d) => {
      const pct = Math.round((d.count / total) * 100);
      const startDeg = (cumulative / total) * 360;
      cumulative += d.count;
      const endDeg = (cumulative / total) * 360;
      return {
        ...d,
        pct,
        startDeg,
        endDeg,
      };
    });

    const conicStops = slices
      .map((s) => `${s.color} ${s.startDeg.toFixed(2)}deg ${s.endDeg.toFixed(2)}deg`)
      .join(', ');

    return {
      totalDepartments: entries.length,
      totalStaff: entries.reduce((acc, e) => acc + e.count, 0),
      slices,
      conicBackground: conicStops ? `conic-gradient(${conicStops})` : 'conic-gradient(#E2E8F0 0deg 360deg)',
    };
  }, [employees, departments]);

  const activeDeptDetail = useMemo(() => {
    if (selectedDeptName) {
      return deptAnalytics.slices.find((s) => s.name === selectedDeptName) || deptAnalytics.slices[0] || null;
    }
    return deptAnalytics.slices[0] || null;
  }, [deptAnalytics, selectedDeptName]);

  const STATUS_PANELS = {
    present: {
      title: 'Present Today',
      badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
      list: todayStats.presentEmployees,
      emptyMsg: 'No check-ins recorded today.',
    },
    wfh: {
      title: 'Work From Home',
      badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
      list: todayStats.wfhEmployees,
      emptyMsg: 'No employees on WFH today.',
    },
    leave: {
      title: 'On Leave Today',
      badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
      list: todayStats.onLeaveEmployees,
      emptyMsg: 'No employees on leave today.',
    },
    not_present: {
      title: 'Not Present Today',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      list: todayStats.notPresentEmployees,
      emptyMsg: 'No not-present employees today.',
    },
  };

  const activeStatusPanel = STATUS_PANELS[activeStatusKey] || STATUS_PANELS.present;

  const kpiCards = (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveStatusKey('present')}
          className={`p-5 rounded-2xl bg-white border text-left transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusKey === 'present'
              ? 'border-orange-500 ring-2 ring-orange-200 shadow-sm'
              : 'border-slate-200/90 hover:border-orange-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-orange-700 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              Present Today
            </span>
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shadow-2xs">
              <UserCheck size={16} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {todayStats.presentTodayCount}
            <span className="text-xs font-bold text-slate-500 ml-1.5">/ {todayStats.totalCount} staff</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveStatusKey('wfh')}
          className={`p-5 rounded-2xl bg-white border text-left transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusKey === 'wfh'
              ? 'border-orange-500 ring-2 ring-orange-200 shadow-sm'
              : 'border-slate-200/90 hover:border-orange-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-orange-700 uppercase tracking-wider">
            <span>Work From Home</span>
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shadow-2xs">
              <Home size={16} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {todayStats.wfhTodayCount}
            <span className="text-xs font-bold text-slate-500 ml-1.5">Remote</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveStatusKey('leave')}
          className={`p-5 rounded-2xl bg-white border text-left transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusKey === 'leave'
              ? 'border-orange-500 ring-2 ring-orange-200 shadow-sm'
              : 'border-slate-200/90 hover:border-orange-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-orange-700 uppercase tracking-wider">
            <span>On Leave Today</span>
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shadow-2xs">
              <CalendarOff size={16} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {todayStats.onLeaveTodayCount}
            <span className="text-xs font-bold text-slate-500 ml-1.5">Approved</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveStatusKey('not_present')}
          className={`p-5 rounded-2xl bg-white border text-left transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusKey === 'not_present'
              ? 'border-orange-500 ring-2 ring-orange-200 shadow-sm'
              : 'border-slate-200/90 hover:border-orange-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-orange-700 uppercase tracking-wider">
            <span>Not Present</span>
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shadow-2xs">
              <UserX size={16} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {todayStats.notPresentTodayCount}
            <span className="text-xs font-bold text-slate-500 ml-1.5">/ {todayStats.totalCount} staff</span>
          </div>
        </button>
      </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {headerTitle ? (
        <HrHeroShell title={headerTitle} onSync={onSync} isLoading={isLoading}>
          {kpiCards}
        </HrHeroShell>
      ) : (
        kpiCards
      )}

      {/* 2. LIVE WORKFORCE STATUS DRILL-DOWN (Shows exact employees for Present, WFH, On Leave, Not Present) */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <h3 className="text-sm font-black text-[#0F172A]">{activeStatusPanel.title}</h3>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'present', label: `Present (${todayStats.presentTodayCount})` },
              { id: 'wfh', label: `WFH (${todayStats.wfhTodayCount})` },
              { id: 'leave', label: `On Leave (${todayStats.onLeaveTodayCount})` },
              { id: 'not_present', label: `Not Present (${todayStats.notPresentTodayCount})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setActiveStatusKey(pill.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                  activeStatusKey === pill.id
                    ? 'bg-[#F28C28] text-white border-[#F28C28]'
                    : 'bg-[#F1F5F9] text-[#334155] border-[#D7DEE7] hover:bg-white'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {activeStatusPanel.list.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            <Users size={28} className="mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-slate-600">{activeStatusPanel.emptyMsg}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeStatusPanel.list.map((emp) => {
              const deptName = Array.isArray(emp.department_id)
                ? emp.department_id[1]
                : (emp.department || 'Latitude Techno Labs');
              let checkInTime = null;
              if (emp.todayAttendance?.check_in) {
                const cin = new Date(emp.todayAttendance.check_in.replace(' ', 'T') + 'Z');
                checkInTime = !Number.isNaN(cin.getTime())
                  ? cin.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
                  : (emp.todayAttendance.check_in.split(' ')[1] || emp.todayAttendance.check_in);
              }
              const email = emp.work_email || emp.email || '';

              return (
                <div
                  key={emp.id}
                  className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex items-start justify-between gap-3.5"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-slate-900 font-black text-sm flex items-center justify-center shrink-0">
                      {(emp.name || 'EM').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{emp.name}</div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">{deptName}</div>
                      {email && (
                        <div className="text-xs text-slate-400 flex items-center gap-1.5 truncate mt-1">
                          <Mail size={12} className="shrink-0" />
                          <span className="truncate">{email}</span>
                        </div>
                      )}
                      {checkInTime && (
                        <div className="text-xs font-mono font-bold text-orange-700 mt-1.5">
                          In: {checkInTime}
                        </div>
                      )}
                      {emp.todayLeave?.leaveType && (
                        <div className="text-[10px] font-bold text-orange-800 mt-1">
                          {emp.todayLeave.leaveType}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${activeStatusPanel.badgeClass}`}>
                    {activeStatusKey === 'present'
                      ? 'Present'
                      : activeStatusKey === 'wfh'
                      ? 'WFH'
                      : activeStatusKey === 'leave'
                      ? 'On Leave'
                      : 'Not Present'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. DEPARTMENT PIE CHART & DEPARTMENT DIRECTORY INSPECTOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Department Distribution Pie / Donut Chart */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 border border-orange-200 flex items-center justify-center">
                <PieChart size={18} />
              </div>
              <h3 className="text-sm font-black text-slate-900">
                Department Distribution
              </h3>
            </div>

            <span className="px-3 py-1 rounded-full text-xs font-black bg-orange-50 text-orange-700 border border-orange-200">
              {deptAnalytics.totalDepartments} Departments
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center py-6">
            {/* Donut Pie Visual */}
            <div className="sm:col-span-5 flex items-center justify-center">
              <div
                className="relative w-52 h-52 rounded-full shadow-inner border border-slate-200 flex items-center justify-center transition-all"
                style={{ background: deptAnalytics.conicBackground }}
              >
                <div className="w-28 h-28 rounded-full bg-white shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center px-2">
                  <span className="text-2xl font-black text-slate-900 leading-none">
                    {deptAnalytics.totalStaff}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mt-1">
                    Employees
                  </span>
                  <span className="text-[10px] font-bold text-orange-600 mt-0.5">
                    {deptAnalytics.totalDepartments} Depts
                  </span>
                </div>
              </div>
            </div>

            {/* Department Slice Legend (Clickable) */}
            <div className="sm:col-span-7 space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {deptAnalytics.slices.length === 0 ? (
                <div className="text-xs text-slate-400 py-8 text-center">
                  No active department records found.
                </div>
              ) : (
                deptAnalytics.slices.map((slice) => {
                  const isSelected = activeDeptDetail?.name === slice.name;
                  return (
                    <button
                      key={slice.name}
                      type="button"
                      onClick={() => setSelectedDeptName(slice.name)}
                      className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-orange-50/80 border-orange-300 shadow-2xs'
                          : 'bg-slate-50/70 border-slate-200/80 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-white shadow-2xs"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {slice.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-black text-slate-900">
                          {slice.count} staff
                        </span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
                          {slice.pct}%
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Total Staff</span>
            <span className="font-bold text-slate-700">{deptAnalytics.totalStaff} Active</span>
          </div>
        </div>

        {/* Right: Selected Department Member Roster */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center shrink-0">
                  <Building2 size={18} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900 truncate">
                    {activeDeptDetail ? activeDeptDetail.name : 'Department Members'}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {activeDeptDetail
                      ? `${activeDeptDetail.count} team member(s) in this department`
                      : 'Select a slice from the pie chart'}
                  </p>
                </div>
              </div>
              {activeDeptDetail && (
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: activeDeptDetail.color }}
                />
              )}
            </div>

            <div className="mt-4 space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {(activeDeptDetail?.members || []).map((emp) => {
                const isPresentToday = todayStats.presentTodayIds.has(Number(emp.id));
                const isOnLeave = todayStats.onLeaveTodayIds.has(Number(emp.id));
                const isWfh = todayStats.wfhTodayIds.has(Number(emp.id));

                return (
                  <div
                    key={emp.id}
                    className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 font-black text-[11px] text-slate-800 flex items-center justify-center shrink-0">
                        {(emp.name || 'EM').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{emp.name}</div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {emp.roleLabel || emp.job_title || 'Team Member'}
                        </div>
                      </div>
                    </div>

                    {isPresentToday ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200 shrink-0">
                        Present
                      </span>
                    ) : isOnLeave ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-800 border border-orange-200 shrink-0">
                        On Leave
                      </span>
                    ) : isWfh ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200 shrink-0">
                        WFH
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white text-slate-500 border border-slate-200 shrink-0">
                        Active Staff
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Briefcase size={12} /> {projects.length} Active Company Projects
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-slate-700">
              <Users size={12} /> {todayStats.totalCount} Current Headcount
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
