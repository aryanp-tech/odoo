// src/pages/employee/AttendancePage.jsx
// Employee Monthly Attendance Sheet & Weekly Telemetry Portal
// Syncs live with Odoo hr.attendance, hr.leave, and Company Holidays

import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { useGetEmployeeDashboardQuery, callOdooKw, getEffectiveEmployeeId, fetchHrAttendances } from '../../services/api/apiSlice';
import { getStoredSession } from '../../services/authService';
import { getCompanyHolidays } from '../../services/employeeService';
import {
  Clock,
  CheckCircle2,
  Download,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

function formatOdooTime(odooDatetime) {
  if (!odooDatetime) return '—';
  try {
    const dt = new Date(odooDatetime.replace(' ', 'T') + 'Z');
    return dt.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '—';
  }
}

function formatDurationHours(hoursVal) {
  const hrs = Number(hoursVal || 0);
  if (!hrs || hrs <= 0) return '0h 00m';
  const wholeH = Math.floor(hrs);
  const mins = Math.round((hrs - wholeH) * 60);
  return `${wholeH}h ${String(mins).padStart(2, '0')}m`;
}

export default function AttendancePage() {
  const user = getStoredSession() || {};
  const empId = user?.employee_id || user?.id || 3;

  const { data: dashboardData } = useGetEmployeeDashboardQuery();
  const weeklyAttendance = dashboardData?.attendance || {};
  const weeklyRows = weeklyAttendance.telemetryRows || [];

  // View mode: 'monthly' (default) | 'weekly'
  const [viewMode, setViewMode] = useState('monthly');

  // Selected Month & Year
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth()); // 0-indexed (0 = Jan, 10 = Nov)
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'Present' | 'Leave' | 'Holiday' | 'Absent'

  // Live monthly records from Odoo
  const [monthAttendances, setMonthAttendances] = useState([]);
  const [monthLeaves, setMonthLeaves] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadMonthlyAttendance = async () => {
    setIsLoading(true);
    try {
      const liveEmpId = (await getEffectiveEmployeeId()) || empId;
      const startDt = new Date(selectedYear, selectedMonth, 0); // 1 day before monthStart for UTC offset safety
      const endDt = new Date(selectedYear, selectedMonth + 1, 2); // 1 day after monthEnd
      const fmtYmd = (d) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const queryStart = fmtYmd(startDt);
      const queryEnd = fmtYmd(endDt);

      // 1. Fetch hr.attendance for the employee in this month (search + read, exclude auto-absent/leave)
      const realAttRecords = await fetchHrAttendances(
        [
          ['employee_id', '=', liveEmpId],
          ['check_in', '>=', `${queryStart} 00:00:00`],
          ['check_in', '<=', `${queryEnd} 23:59:59`],
        ],
        ['id', 'check_in', 'check_out', 'worked_hours', 'is_leave', 'is_auto_absent'],
        { order: 'check_in asc', limit: 200 }
      );
      setMonthAttendances(realAttRecords);

      // 2. Fetch approved/pending hr.leave overlapping this month
      const leaveRecords =
        (await callOdooKw(
          'hr.leave',
          'search_read',
          [
            [
              ['employee_id', '=', liveEmpId],
              ['state', 'in', ['validate', 'validate1', 'confirm']],
            ],
          ],
          {
            fields: [
              'id',
              'name',
              'holiday_status_id',
              'request_date_from',
              'request_date_to',
              'date_from',
              'date_to',
              'number_of_days',
              'state',
            ],
          }
        )) || [];
      setMonthLeaves(Array.isArray(leaveRecords) ? leaveRecords : []);
    } catch (err) {
      console.warn('Monthly attendance fetch warning:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMonthlyAttendance();
  }, [empId, selectedYear, selectedMonth, weeklyAttendance.clockedIn, weeklyRows.length]);

  // Build complete day-by-day Monthly Attendance Sheet (Day 1 to End of Month)
  const monthlySheet = useMemo(() => {
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const holidays = getCompanyHolidays(String(selectedYear));
    const nowDt = new Date();
    const todayStr = `${nowDt.getFullYear()}-${String(nowDt.getMonth() + 1).padStart(2, '0')}-${String(
      nowDt.getDate()
    ).padStart(2, '0')}`;

    // Index attendances by YYYY-MM-DD (using local date from check_in UTC string)
    const attByDate = {};
    monthAttendances.forEach((att) => {
      if (!att.check_in) return;
      const cinDate = new Date(att.check_in.replace(' ', 'T') + 'Z');
      const key = `${cinDate.getFullYear()}-${String(cinDate.getMonth() + 1).padStart(2, '0')}-${String(
        cinDate.getDate()
      ).padStart(2, '0')}`;
      if (!attByDate[key]) attByDate[key] = [];
      attByDate[key].push(att);
    });

    const rows = [];
    let workingDaysCount = 0;
    let presentDaysCount = 0;
    let totalWorkedHours = 0;
    let leaveDaysCount = 0;
    let holidayDaysCount = 0;
    let absentDaysCount = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(selectedYear, selectedMonth, day);
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(
        2,
        '0'
      )}`;
      const dayOfWeek = dateObj.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isFuture = dateStr > todayStr;
      const isToday = dateStr === todayStr;

      if (isFuture) {
        continue;
      }

      const dayLabel = dateObj.toLocaleDateString('en-US', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
      });

      // Check holiday
      const holiday = holidays.find((h) => h.date === dateStr);

      // Check leave overlapping this day
      const matchedLeave = monthLeaves.find((lv) => {
        const from = (lv.request_date_from || lv.date_from || '').split(' ')[0];
        const to = (lv.request_date_to || lv.date_to || from).split(' ')[0];
        return from && dateStr >= from && dateStr <= to;
      });

      // Check attendance punches on this day
      const dayAtts = attByDate[dateStr] || [];
      const firstAtt = dayAtts[0] || null;
      const lastAtt = dayAtts[dayAtts.length - 1] || null;
      const isActiveShift = dayAtts.some((a) => !a.check_out);
      const dayHours = dayAtts.reduce((acc, a) => {
        if (!a.check_out && a.check_in) {
          const cinMs = new Date(a.check_in.replace(' ', 'T') + 'Z').getTime();
          return acc + Math.max(0, (Date.now() - cinMs) / 3600000);
        }
        return acc + (Number(a.worked_hours) || 0);
      }, 0);

      let status = 'Absent';
      let category = 'Absent';
      let notes = 'No check-in recorded for completed workday';
      let clockIn = '—';
      let clockOut = '—';
      let netHoursLabel = '—';

      if (!isWeekend && !holiday) {
        workingDaysCount++;
      }

      if (dayAtts.length > 0) {
        presentDaysCount++;
        totalWorkedHours += dayHours;
        clockIn = formatOdooTime(firstAtt.check_in);
        clockOut = isActiveShift ? 'Active Shift' : formatOdooTime(lastAtt.check_out);
        netHoursLabel = isActiveShift && dayHours === 0 ? 'In Progress' : formatDurationHours(dayHours);

        // Flexible office schedule: no Late Check-In penalty regardless of check-in time
        status = isActiveShift ? 'Active Shift' : 'Present';
        category = 'Present';
        notes = user?.location || 'Ahmedabad HQ';
      } else if (holiday) {
        holidayDaysCount++;
        status = 'Holiday';
        category = 'Holiday';
        notes = holiday.name;
      } else if (matchedLeave) {
        const lvType = Array.isArray(matchedLeave.holiday_status_id)
          ? matchedLeave.holiday_status_id[1]
          : 'Time Off';
        const isWfhLeave = /wfh|work from home|remote/i.test(lvType);
        if (isWfhLeave) {
          presentDaysCount++;
          status = matchedLeave.state === 'confirm' ? 'WFH (Pending)' : 'Work From Home';
          category = 'Present';
          notes = matchedLeave.name || 'Remote / WFH';
        } else {
          leaveDaysCount++;
          status = matchedLeave.state === 'confirm' ? 'Leave (Pending)' : lvType;
          category = 'Leave';
          notes = matchedLeave.name || lvType;
        }
      } else if (isWeekend) {
        status = 'Weekend';
        category = 'Weekend';
        notes = dayOfWeek === 0 ? 'Sunday Off' : 'Saturday Off';
      } else if (isToday) {
        // Flexible schedule: do NOT mark Absent in first half (before/until 12pm) or while today is ongoing
        status = 'Awaiting Check-In';
        category = 'Upcoming';
        notes = 'Flexible office hours — active workday';
      } else if (isFuture) {
        status = 'Upcoming';
        category = 'Upcoming';
        notes = 'Scheduled workday';
      } else {
        absentDaysCount++;
        status = 'Absent';
        category = 'Absent';
      }

      rows.push({
        day,
        dateStr,
        dayLabel,
        isWeekend,
        isToday,
        isFuture,
        clockIn,
        clockOut,
        netHours: dayHours,
        netHoursLabel,
        status,
        category,
        notes,
      });
    }

    const monthlyTargetHours = workingDaysCount * 8;
    const completionPct =
      monthlyTargetHours > 0 ? Math.min(100, Math.round((totalWorkedHours / monthlyTargetHours) * 100)) : 0;
    const dailyAvg = presentDaysCount > 0 ? (totalWorkedHours / presentDaysCount).toFixed(1) : '0.0';

    return {
      rows,
      workingDaysCount,
      presentDaysCount,
      totalWorkedHours,
      monthlyTargetHours,
      completionPct,
      dailyAvg,
      leaveDaysCount,
      holidayDaysCount,
      absentDaysCount,
    };
  }, [selectedYear, selectedMonth, monthAttendances, monthLeaves, user?.location]);

  const filteredMonthlyRows = useMemo(() => {
    if (statusFilter === 'ALL') return monthlySheet.rows;
    return monthlySheet.rows.filter((r) => r.category === statusFilter);
  }, [monthlySheet.rows, statusFilter]);

  const monthTitle = new Date(selectedYear, selectedMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    const dt = new Date(selectedYear, selectedMonth - 1, 1);
    setSelectedYear(dt.getFullYear());
    setSelectedMonth(dt.getMonth());
  };

  const handleNextMonth = () => {
    const dt = new Date(selectedYear, selectedMonth + 1, 1);
    setSelectedYear(dt.getFullYear());
    setSelectedMonth(dt.getMonth());
  };

  const handleCurrentMonth = () => {
    const cur = new Date();
    setSelectedYear(cur.getFullYear());
    setSelectedMonth(cur.getMonth());
  };

  // Real CSV Export of Monthly Attendance Sheet
  const handleExport = () => {
    const headers = ['Date', 'Day', 'Status', 'Clock In', 'Clock Out', 'Worked Hours', 'Notes'];
    const csvRows = [
      headers.join(','),
      ...filteredMonthlyRows.map((r) =>
        [
          r.dateStr,
          `"${r.dayLabel}"`,
          `"${r.status}"`,
          `"${r.clockIn}"`,
          `"${r.clockOut}"`,
          `"${r.netHoursLabel}"`,
          `"${(r.notes || '').replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Attendance_${(user?.name || 'Employee').replace(/\s+/g, '_')}_${selectedYear}-${String(
      selectedMonth + 1
    ).padStart(2, '0')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${monthTitle} attendance sheet!`);
  };

  // Weekly telemetry fallback calculations
  const weeklyLogged = Number(weeklyAttendance.weeklyLoggedHours || 0);
  const weeklyTarget = Number(weeklyAttendance.weeklyTarget || 40.0);
  const weeklyCompletionPct = weeklyTarget > 0 ? Math.min(100, Math.round((weeklyLogged / weeklyTarget) * 100)) : 0;
  const weeklyDailyAvg = weeklyRows.length > 0 ? (weeklyLogged / weeklyRows.length).toFixed(1) : '0.0';
  const weeklyOvertime = Math.max(0, weeklyLogged - weeklyTarget).toFixed(1);

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex text-slate-800">
      <Sidebar activeTab="attendance" />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <TopNavbar user={user} />

        <main className="flex-1 p-5 md:p-6 overflow-y-auto">
          <div className="max-w-[1360px] mx-auto space-y-4.5">
            {/* Hero Wrapper (#FDF1E6 Main Component) */}
            <div className="bg-[#FDF1E6] rounded-3xl border border-[#F5D5B8] p-5 sm:p-6 space-y-4 shadow-xs">
              {/* Page Header */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <CalendarDays size={20} className="text-orange-600" />
                <span>Attendance &amp; Monthly Sheet</span>
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                {/* View Mode Switcher */}
                <div className="flex items-center p-1 bg-white rounded-xl border border-[#E2E8F0] text-xs font-bold gap-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('monthly')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      viewMode === 'monthly'
                        ? 'bg-[#0F172A] text-white shadow-xs'
                        : 'bg-white text-[#0F172A] hover:bg-slate-50'
                    }`}
                  >
                    Monthly Sheet
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('weekly')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      viewMode === 'weekly'
                        ? 'bg-[#0F172A] text-white shadow-xs'
                        : 'bg-white text-[#0F172A] hover:bg-slate-50'
                    }`}
                  >
                    Weekly Telemetry
                  </button>
                </div>

                <button
                  type="button"
                  onClick={loadMonthlyAttendance}
                  title="Refresh attendance records"
                  className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 shadow-2xs transition-colors cursor-pointer"
                >
                  <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
                </button>

                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs transition-colors cursor-pointer"
                >
                  <Download size={14} className="text-slate-500" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {viewMode === 'monthly' && (
              <>
                {/* Month Navigation & Filter Bar */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                  {/* Month / Year Switcher */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                      <button
                        type="button"
                        onClick={handlePrevMonth}
                        title="Previous Month"
                        className="p-2 hover:bg-white text-slate-700 border-r border-slate-200 cursor-pointer transition-colors"
                      >
                        <ChevronLeft size={15} />
                      </button>
                      <span className="px-3.5 py-1.5 text-xs font-black text-slate-900 min-w-[140px] text-center bg-white">
                        {monthTitle}
                      </span>
                      <button
                        type="button"
                        onClick={handleNextMonth}
                        title="Next Month"
                        className="p-2 hover:bg-white text-slate-700 border-l border-slate-200 cursor-pointer transition-colors"
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleCurrentMonth}
                      className="px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-bold cursor-pointer transition-colors"
                    >
                      This Month
                    </button>
                  </div>

                  {/* Status Filter Pills */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      { id: 'ALL', label: 'All Days' },
                      { id: 'Present', label: `Present (${monthlySheet.presentDaysCount})` },
                      { id: 'Leave', label: `Leaves (${monthlySheet.leaveDaysCount})` },
                      { id: 'Absent', label: `Absent (${monthlySheet.absentDaysCount})` },
                    ].map((pill) => (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setStatusFilter(pill.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                          statusFilter === pill.id
                            ? 'bg-orange-600 text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                        }`}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4 Monthly Summary KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="bg-white rounded-xl border border-slate-200/90 p-4.5 shadow-xs">
                    <div className="text-[10px] font-bold text-orange-700 tracking-wider uppercase mb-1">
                      Monthly Hours Worked
                    </div>
                    <div className="text-3xl font-black text-slate-900 tracking-tight">
                      {monthlySheet.totalWorkedHours.toFixed(1)}h
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Target: {monthlySheet.monthlyTargetHours}h ({monthlySheet.completionPct}%)
                    </p>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-3">
                      <div
                        className="bg-orange-500 h-full rounded-full"
                        style={{ width: `${monthlySheet.completionPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200/90 p-4.5 shadow-xs">
                    <div className="text-[10px] font-bold text-orange-700 tracking-wider uppercase mb-1">
                      Days Present
                    </div>
                    <div className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                      <span>{monthlySheet.presentDaysCount}</span>
                      <span className="text-sm font-bold text-slate-400">
                        / {monthlySheet.workingDaysCount}
                      </span>
                      <CheckCircle2 size={18} className="text-orange-500 ml-1" />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Flexible office schedule ({monthlySheet.workingDaysCount > 0 ? Math.round((monthlySheet.presentDaysCount / monthlySheet.workingDaysCount) * 100) : 0}%)
                    </p>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-3">
                      <div
                        className="bg-orange-500 h-full rounded-full"
                        style={{
                          width: `${
                            monthlySheet.workingDaysCount > 0
                              ? Math.min(100, Math.round((monthlySheet.presentDaysCount / monthlySheet.workingDaysCount) * 100))
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200/90 p-4.5 shadow-xs">
                    <div className="text-[10px] font-bold text-orange-700 tracking-wider uppercase mb-1">
                      Daily Average
                    </div>
                    <div className="text-3xl font-black text-slate-900 tracking-tight">
                      {monthlySheet.dailyAvg}h
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Standard shift is 8.0h/day
                    </p>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-3">
                      <div
                        className="bg-orange-500 h-full rounded-full"
                        style={{ width: `${Math.min(100, Math.round((Number(monthlySheet.dailyAvg) / 8) * 100))}%` }}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200/90 p-4.5 shadow-xs">
                    <div className="text-[10px] font-bold text-orange-700 tracking-wider uppercase mb-1">
                      Leaves Taken &amp; Absent ({monthTitle.split(' ')[0]})
                    </div>
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-black text-slate-900 tracking-tight">
                          {monthlySheet.leaveDaysCount}
                        </span>
                        <span className="text-xs font-bold text-slate-600">
                          {monthlySheet.leaveDaysCount === 1 ? 'Leave' : 'Leaves'}
                        </span>
                      </div>
                      <span className="text-slate-300 font-bold">•</span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-slate-900 tracking-tight">
                          {monthlySheet.absentDaysCount}
                        </span>
                        <span className="text-xs font-bold text-slate-600">
                          Absent
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-3 flex">
                      <div
                        className="bg-orange-500 h-full transition-all"
                        style={{
                          width: `${
                            monthlySheet.workingDaysCount > 0
                              ? Math.min(100, Math.round((monthlySheet.leaveDaysCount / monthlySheet.workingDaysCount) * 100))
                              : 0
                          }%`,
                        }}
                      />
                      <div
                        className="bg-orange-300 h-full transition-all"
                        style={{
                          width: `${
                            monthlySheet.workingDaysCount > 0
                              ? Math.min(100, Math.round((monthlySheet.absentDaysCount / monthlySheet.workingDaysCount) * 100))
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
            </div>

            {viewMode === 'monthly' ? (
              <>
                {/* Monthly Day-by-Day Attendance Sheet Table */}
                <div className="bg-white rounded-2xl border border-[#e2e8f0] p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      {monthTitle} — Daily Attendance Sheet ({filteredMonthlyRows.length} Days)
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {user?.name || 'Employee'} • Live Odoo Records
                    </span>
                  </div>

                  {isLoading ? (
                    <div className="py-12 text-center text-slate-400">
                      <div className="w-7 h-7 border-3 border-orange-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-600">Loading monthly attendance sheet...</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/80">
                            <th className="py-2.5 px-3 font-semibold">Date</th>
                            <th className="py-2.5 px-3 font-semibold">Clock In</th>
                            <th className="py-2.5 px-3 font-semibold">Clock Out</th>
                            <th className="py-2.5 px-3 font-semibold">Worked Hours</th>
                            <th className="py-2.5 px-3 font-semibold">Location / Remarks</th>
                            <th className="py-2.5 px-3 font-semibold text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {filteredMonthlyRows.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-10 text-center text-slate-400 text-xs">
                                No days match the selected filter in {monthTitle}.
                              </td>
                            </tr>
                          ) : (
                            filteredMonthlyRows.map((row) => (
                              <tr
                                key={row.dateStr}
                                className={`transition-colors ${
                                  row.isToday
                                    ? 'bg-orange-50/50'
                                    : row.category === 'Holiday'
                                    ? 'bg-orange-50'
                                    : row.isWeekend
                                    ? 'bg-slate-50/70 text-slate-500'
                                    : 'hover:bg-slate-50/70'
                                }`}
                              >
                                <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                                  <div className="flex items-center gap-2">
                                    <span>{row.dayLabel}</span>
                                    {row.isToday && (
                                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-orange-600 text-white">
                                        Today
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                                  {row.clockIn}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                                  {row.clockOut}
                                </td>
                                <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                                  {row.netHoursLabel}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600 max-w-xs truncate" title={row.notes}>
                                  {row.category === 'Holiday' ? (
                                    <span className="inline-flex items-center gap-1 font-bold text-orange-800">
                                      <Sparkles size={12} className="text-orange-600 shrink-0" />
                                      <span>{row.notes}</span>
                                    </span>
                                  ) : (
                                    row.notes
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                  {row.status === 'Active Shift' ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-600 text-white">
                                      Active Shift
                                    </span>
                                  ) : row.category === 'Present' ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border bg-orange-50 text-orange-700 border-orange-200">
                                      {row.status}
                                    </span>
                                  ) : row.category === 'Holiday' ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-900 border border-orange-300">
                                      Holiday
                                    </span>
                                  ) : row.category === 'Leave' ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                                      {row.status}
                                    </span>
                                  ) : row.category === 'Weekend' ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                      Weekend
                                    </span>
                                  ) : row.category === 'Upcoming' ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                      {row.status}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                      Absent
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* WEEKLY TELEMETRY VIEW */
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="bg-white rounded-xl border border-slate-200/90 p-4.5 shadow-xs">
                    <div className="text-[10px] font-bold text-orange-700 tracking-wider uppercase mb-1">
                      Weekly Logged
                    </div>
                    <div className="text-3xl font-black text-slate-900 tracking-tight">
                      {weeklyLogged.toFixed(1)}h
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Target: {weeklyTarget.toFixed(1)}h ({weeklyCompletionPct}% completion)
                    </p>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-3">
                      <div className="bg-orange-500 h-full rounded-full" style={{ width: `${weeklyCompletionPct}%` }} />
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200/90 p-4.5 shadow-xs">
                    <div className="text-[10px] font-bold text-orange-700 tracking-wider uppercase mb-1">
                      Flexible Schedule
                    </div>
                    <div className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                      <span>{weeklyRows.length} Days</span>
                      <CheckCircle2 size={20} className={weeklyRows.length > 0 ? 'text-orange-500' : 'text-slate-300'} />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Flexible office hours — no late punch-in marks
                    </p>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-3">
                      <div
                        className="bg-orange-500 h-full rounded-full"
                        style={{ width: weeklyRows.length > 0 ? '100%' : '0%' }}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200/90 p-4.5 shadow-xs">
                    <div className="text-[10px] font-bold text-orange-700 tracking-wider uppercase mb-1">
                      Daily Average
                    </div>
                    <div className="text-3xl font-black text-slate-900 tracking-tight">
                      {weeklyDailyAvg}h
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Standard shift is 8.0h/day</p>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-3">
                      <div
                        className="bg-orange-500 h-full rounded-full"
                        style={{ width: `${Math.min(100, Math.round((Number(weeklyDailyAvg) / 8) * 100))}%` }}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200/90 p-4.5 shadow-xs">
                    <div className="text-[10px] font-bold text-orange-700 tracking-wider uppercase mb-1">
                      Overtime Accrued
                    </div>
                    <div className="text-3xl font-black text-slate-900 tracking-tight">
                      +{weeklyOvertime}h
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Eligible for comp-off conversion</p>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-3">
                      <div
                        className="bg-orange-500 h-full rounded-full"
                        style={{ width: `${Math.min(100, Math.round((Number(weeklyOvertime) / 5) * 100))}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-[#e2e8f0] p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Biometric Shift Records &amp; Logs
                    </h3>
                    <span className="text-xs font-bold text-slate-500">Current Week</span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          <th className="pb-2.5 font-semibold">Workday / Date</th>
                          <th className="pb-2.5 font-semibold">Clock In</th>
                          <th className="pb-2.5 font-semibold">Clock Out</th>
                          <th className="pb-2.5 font-semibold">Net Hours</th>
                          <th className="pb-2.5 font-semibold">Location Hub</th>
                          <th className="pb-2.5 font-semibold text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 font-medium">
                        {weeklyRows.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-12 text-center text-slate-400">
                              <Clock size={28} className="mx-auto mb-2 text-slate-300" />
                              <p className="font-semibold text-slate-600 text-sm">No Attendance Records Found</p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                No clock-in telemetry recorded in Odoo for this period.
                              </p>
                            </td>
                          </tr>
                        ) : (
                          weeklyRows.map((row) => (
                            <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3 font-bold text-slate-900">{row.dateLabel}</td>
                              <td className="py-3 text-slate-600 font-mono font-medium">{row.punchIn}</td>
                              <td className="py-3 text-slate-600 font-mono font-medium">{row.punchOut || 'Active Shift'}</td>
                              <td className="py-3 font-bold text-slate-800">{row.netTime}</td>
                              <td className="py-3 text-slate-500">{user?.location || 'Ahmedabad HQ'}</td>
                              <td className="py-3 text-right">
                                {row.isActiveShift ? (
                                  <span className="inline-flex items-center justify-center whitespace-nowrap text-[10px] font-bold px-3 py-0.5 rounded-full bg-orange-600 text-white">
                                    Active Shift
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center justify-center whitespace-nowrap text-[10px] font-semibold px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-100">
                                    {row.statusTag}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
