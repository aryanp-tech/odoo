// src/components/hr/tabs/HrAttendanceTab.jsx
import React, { useMemo } from 'react';
import {
  Clock,
  ArrowLeft,
  Building2,
  Mail,
  UserCheck,
  CalendarCheck,
  Calendar,
  Edit3,
  Search,
  X,
  ChevronRight,
  BarChart3,
  ArrowUpRight,
} from 'lucide-react';
import { IndividualEmployeeGraphs, computeEmployeeAnalytics } from './HrAnalyticsTab';

export default function HrAttendanceTab({
  employees = [],
  filteredEmployees = [],
  selectedEmployeeId,
  setSelectedEmployeeId,
  selectedEmployee,
  selectedEmpStats,
  attendanceSearchQuery,
  setAttendanceSearchQuery,
  getEmployeeStats,
  onEditAttendance,
  attendances = [],
  leaves = [],
  allocations = [],
  projects = [],
  timesheets = [],
  departments = [],
  onOpenAnalytics,
}) {
  // Compute the 5-graph telemetry suite for the selected individual employee
  const individualAnalyticsData = useMemo(() => {
    if (!selectedEmployee) return null;
    return computeEmployeeAnalytics(selectedEmployee, attendances, leaves, timesheets, projects);
  }, [selectedEmployee, attendances, leaves, timesheets, projects]);
  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* VIEW A: SELECTED EMPLOYEE ATTENDANCE DETAIL & STATS */}
      {selectedEmployee && selectedEmpStats ? (
        <div className="space-y-5">
          {/* Top Control Bar: Back Button, Switcher & Quick Action */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <button
              type="button"
              onClick={() => setSelectedEmployeeId(null)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>Back to All Employees</span>
            </button>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Switch Employee:</span>
              <select
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(Number(e.target.value))}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({Array.isArray(emp.department_id) ? emp.department_id[1] : 'Staff'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Employee Profile Summary Banner */}
          <div className="bg-gradient-to-r from-[#DDD6FE] via-[#BAE6FD] to-[#A7F3D0] rounded-3xl p-6 text-slate-900 border border-slate-300/70 shadow-xs relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/95 text-slate-900 border border-slate-200 font-black text-2xl flex items-center justify-center shadow-xs shrink-0">
                {selectedEmployee.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900">{selectedEmployee.name}</h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-slate-900 border border-slate-200">
                    #EMP-{String(selectedEmployee.id).padStart(3, '0')}
                  </span>
                  {selectedEmpStats.isCurrentlyClockedIn ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#A7F3D0] text-emerald-950 border border-[#6EE7B7]">
                      <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                      <span>Currently Clocked In</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/80 text-slate-700 border border-slate-200">
                      Shift Inactive
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-800 font-semibold">
                  {selectedEmployee.job_title || 'Software Engineer'}
                </p>
                <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-700 font-medium">
                  <span className="inline-flex items-center gap-1">
                    <Building2 size={13} />
                    {Array.isArray(selectedEmployee.department_id)
                      ? selectedEmployee.department_id[1]
                      : 'Latitude Tech'}
                  </span>
                  {selectedEmployee.work_email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail size={13} />
                      {selectedEmployee.work_email}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Top 3 KPI Summary Cards with vibrant distinct colors */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* KPI 1: TOTAL PRESENT DAYS */}
            <div className="bg-[#A7F3D0] rounded-2xl border border-[#6EE7B7] p-5 shadow-2xs hover:shadow-md transition-shadow relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-950">
                  Total Present Days
                </span>
                <div className="w-10 h-10 rounded-xl bg-white/90 text-emerald-900 flex items-center justify-center font-bold shadow-2xs">
                  <UserCheck size={20} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-950">
                  {selectedEmpStats.totalPresentDays}
                </span>
                <span className="text-xs font-bold text-emerald-900">Days Present</span>
              </div>
              <p className="text-[11px] text-emerald-900 font-medium mt-2">
                Unique calendar work days clocked in Odoo 14
              </p>
              <div className="mt-3 pt-3 border-t border-[#6EE7B7] flex items-center justify-between text-[11px]">
                <span className="text-emerald-900">Total Shift Logs:</span>
                <span className="font-bold text-emerald-950">{selectedEmpStats.totalLogs} records</span>
              </div>
            </div>

            {/* KPI 2: AVERAGE WORKING HOURS */}
            <div className="bg-[#BAE6FD] rounded-2xl border border-[#7DD3FC] p-5 shadow-2xs hover:shadow-md transition-shadow relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-black uppercase tracking-wider text-sky-950">
                  Average Working Hours
                </span>
                <div className="w-10 h-10 rounded-xl bg-white/90 text-sky-900 flex items-center justify-center font-bold shadow-2xs">
                  <Clock size={20} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-sky-950">
                  {selectedEmpStats.avgHours}
                </span>
                <span className="text-xs font-bold text-sky-900">hrs / day</span>
              </div>
              <p className="text-[11px] text-sky-900 font-medium mt-2">
                Calculated from completed shift check-outs
              </p>
              <div className="mt-3 pt-3 border-t border-[#7DD3FC] flex items-center justify-between text-[11px]">
                <span className="text-sky-900">Target Benchmark:</span>
                <span className="font-bold text-sky-950">8.0 hrs / shift (Standard)</span>
              </div>
            </div>

            {/* KPI 3: HOW MANY LEAVES THEY HAVE */}
            <div className="bg-[#FDE68A] rounded-2xl border border-[#FCD34D] p-5 shadow-2xs hover:shadow-md transition-shadow relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-950">
                  Leaves Balance
                </span>
                <div className="w-10 h-10 rounded-xl bg-white/90 text-amber-900 flex items-center justify-center font-bold shadow-2xs">
                  <CalendarCheck size={20} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-amber-950">
                  {selectedEmpStats.remainingLeaves}
                </span>
                <span className="text-xs font-bold text-amber-950">Days Available</span>
              </div>
              <p className="text-[11px] text-amber-900 font-medium mt-2">
                {selectedEmpStats.totalTaken} days taken • {selectedEmpStats.totalAllocated} total annual quota
              </p>
              <div className="mt-3 pt-3 border-t border-[#F9E79F] flex flex-wrap items-center gap-2 text-[10px] font-bold">
                <span className="px-2 py-0.5 rounded-md bg-white/85 text-amber-950 border border-amber-300">
                  Paid: {selectedEmpStats.remainingPaid}d
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white/85 text-rose-900 border border-rose-300">
                  Sick: {selectedEmpStats.remainingSick}d
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white/85 text-sky-900 border border-sky-300">
                  WFH: {selectedEmpStats.remainingWfh}d
                </span>
              </div>
            </div>
          </div>

          {/* 5 CORE INDIVIDUAL WORKFORCE TELEMETRY & ANALYTICS GRAPHS */}
          {individualAnalyticsData && (
            <div className="space-y-4 pt-2">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#D6EAF8] text-slate-900 border border-[#AED6F1] flex items-center justify-center font-bold">
                    <BarChart3 size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      Workforce Performance &amp; Telemetry Graphs
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Individual Attendance, Punctuality, Leaves, Punch Times &amp; Active Projects
                    </p>
                  </div>
                </div>

                {onOpenAnalytics && (
                  <button
                    type="button"
                    onClick={() => onOpenAnalytics(selectedEmployee.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold border border-slate-200 shadow-2xs transition-colors cursor-pointer shrink-0"
                  >
                    <span>Compare with All Staff</span>
                    <ArrowUpRight size={13} />
                  </button>
                )}
              </div>

              <IndividualEmployeeGraphs selectedEmpData={individualAnalyticsData} showBackButton={false} />
            </div>
          )}

          {/* Below: All Attendance Sheet Logs */}
          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
              <h3 className="text-sm font-bold text-slate-900">Attendance Sheet Logs</h3>
              <span className="text-xs font-bold text-slate-900 bg-[#DDEBF7] px-3 py-1 rounded-full border border-[#D4E6F1]">
                {selectedEmpStats.records.length} Shift Logs
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase font-black text-[10px] tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Log Date</th>
                    <th className="px-4 py-3.5">Check-In Time</th>
                    <th className="px-4 py-3.5">Check-Out Time</th>
                    <th className="px-4 py-3.5">Worked Hours</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">HR Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedEmpStats.records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                        <div className="max-w-xs mx-auto space-y-2">
                          <Clock size={32} className="mx-auto text-slate-300" />
                          <p className="font-semibold text-slate-600">No attendance logs found for this employee</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    selectedEmpStats.records.map((att) => {
                      const isClockedIn = !att.check_out;
                      const hours = att.worked_hours || 0;
                      const h = Math.floor(hours);
                      const m = Math.round((hours - h) * 60);
                      const hoursFormatted = `${h}h ${m}m`;
                      const dateStr = att.check_in ? att.check_in.split(' ')[0] : 'Today';

                      return (
                        <tr key={att.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-5 py-3.5 font-semibold text-slate-900">
                            <div className="flex items-center gap-2">
                              <Calendar size={14} className="text-slate-400" />
                              <span>{dateStr}</span>
                              <span className="text-[10px] text-slate-400 font-mono">#{att.id}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-slate-700">
                            {att.check_in ? att.check_in.split(' ')[1] || att.check_in : '--:--'}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-slate-700">
                            {att.check_out ? (
                              att.check_out.split(' ')[1] || att.check_out
                            ) : (
                              <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                Currently In Office
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono font-bold text-slate-800">
                            {isClockedIn ? 'In Progress' : hoursFormatted}
                          </td>
                          <td className="px-4 py-3.5">
                            {isClockedIn ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                <span>Clocked In</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                                Shift Completed
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => onEditAttendance(att)}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold text-slate-900 bg-[#DDEBF7] hover:bg-[#D4E6F1] transition-colors cursor-pointer border border-[#D4E6F1]"
                            >
                              <Edit3 size={13} />
                              <span>Edit Log</span>
                            </button>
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
      ) : (
        /* VIEW B: SHOWCASE ALL EMPLOYEES DIRECTORY (DEFAULT) */
        <div className="space-y-4">
          {/* Header & Name Search Bar Strip */}
          <div className="bg-[#DDEBF7] rounded-2xl border border-[#BDD7EE] p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#DDEBF7] text-slate-900 border border-[#D4E6F1] flex items-center justify-center font-bold">
                <Clock size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Employee Attendance &amp; Workforce</h3>
                <p className="text-[11px] text-slate-600 font-medium">Click any employee card to view their 5 telemetry graphs and attendance logs</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
              {onOpenAnalytics && (
                <button
                  type="button"
                  onClick={() => onOpenAnalytics()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs shadow-xs hover:bg-black transition-colors cursor-pointer shrink-0"
                >
                  <BarChart3 size={15} />
                  <span>Workforce Analytics &amp; Graphs</span>
                </button>
              )}

              <div className="relative w-full sm:w-72">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={attendanceSearchQuery}
                  onChange={(e) => setAttendanceSearchQuery(e.target.value)}
                  placeholder="Search employee by name..."
                  className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs placeholder:text-slate-400 focus:bg-white focus:border-[#D4E6F1] transition-colors"
                />
                {attendanceSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setAttendanceSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Employees Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEmployees.length === 0 ? (
              <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
                No employees match the filter criteria.
              </div>
            ) : (
              filteredEmployees.map((emp) => {
                const stats = getEmployeeStats(emp.id);
                const deptName = Array.isArray(emp.department_id) ? emp.department_id[1] : 'Latitude Tech';
                const empCode = `#EMP-${String(emp.id).padStart(3, '0')}`;

                return (
                  <div
                    key={emp.id}
                    onClick={() => setSelectedEmployeeId(emp.id)}
                    className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:shadow-lg hover:border-sky-300 transition-all duration-200 cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      {/* Header: Avatar, Name, Department, Employee ID */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-[#DDEBF7] text-slate-900 border border-[#D4E6F1] font-black text-sm flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                            {emp.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-slate-900 group-hover:text-black transition-colors leading-tight">
                              {emp.name}
                            </h4>
                            <p className="text-[11px] text-slate-500 font-medium truncate max-w-[170px] mt-0.5">
                              {emp.job_title || 'Software Engineer'}
                            </p>
                          </div>
                        </div>

                        <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 shrink-0">
                          {empCode}
                        </span>
                      </div>

                      {/* Department badge & Current Punch Status */}
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#DDEBF7] text-slate-900 border border-[#D4E6F1] truncate max-w-[180px]">
                          {deptName}
                        </span>

                        {stats.isCurrentlyClockedIn ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Clocked In</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 shrink-0">
                            Shift Done
                          </span>
                        )}
                      </div>

                      {/* 3 Metrics Mini Bar inside the card */}
                      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-center">
                        <div>
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Present</span>
                          <strong className="text-xs font-black text-emerald-700">
                            {stats.totalPresentDays}d
                          </strong>
                        </div>
                        <div className="border-x border-slate-200">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Avg Hrs</span>
                          <strong className="text-xs font-black text-indigo-700">
                            {stats.avgHours}h
                          </strong>
                        </div>
                        <div>
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Leaves</span>
                          <strong className="text-xs font-black text-amber-700">
                            {stats.remainingLeaves}d
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-900 group-hover:text-black">
                      <span className="text-[11px] text-slate-400 font-medium">
                        {stats.totalLogs} logs logged
                      </span>
                      <div className="flex items-center gap-2">
                        {onOpenAnalytics && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenAnalytics(emp.id);
                            }}
                            className="p-1.5 rounded-lg bg-[#DDEBF7] text-slate-900 hover:bg-[#D4E6F1] border border-[#AED6F1] transition-colors cursor-pointer"
                            title="Open 5 Workforce Graphs for this employee"
                          >
                            <BarChart3 size={13} />
                          </button>
                        )}
                        <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                          <span>View Details &amp; Graphs</span>
                          <ChevronRight size={14} />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
