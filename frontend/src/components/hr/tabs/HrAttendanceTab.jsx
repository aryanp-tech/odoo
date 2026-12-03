// src/components/hr/tabs/HrAttendanceTab.jsx
// Clean HR Attendance View: Directly open any employee's individual Attendance Sheet Time Logs

import React, { useMemo, useState } from 'react';
import {
  Clock,
  ArrowLeft,
  Building2,
  Mail,
  Calendar,
  CalendarOff,
  UserCheck,
  Edit3,
  Search,
  X,
  ChevronRight,
} from 'lucide-react';

export default function HrAttendanceTab({
  employees = [],
  filteredEmployees = [],
  selectedEmployeeId,
  setSelectedEmployeeId,
  selectedEmployee,
  selectedEmpStats,
  attendanceSearchQuery,
  setAttendanceSearchQuery,
  attendanceMonth = 'ALL',
  setAttendanceMonth,
  availableAttendanceMonths = [],
  getEmployeeStats,
  onEditAttendance,
}) {
  const [groupByMode, setGroupByMode] = useState('day'); // 'day' | 'week' | 'none'

  const formatDuration = (hoursFloat) => {
    const hours = Number(hoursFloat) || 0;
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const parseOdooDate = (odooDatetime) => {
    if (!odooDatetime) return null;
    const d = new Date(odooDatetime.replace(' ', 'T') + 'Z');
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const formatLocalTime = (odooDatetime) => {
    if (!odooDatetime) return '--:--';
    const d = parseOdooDate(odooDatetime);
    if (!d) return odooDatetime.split(' ')[1] || odooDatetime;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const formatLocalDate = (odooDatetime) => {
    if (!odooDatetime) return 'Today';
    const d = parseOdooDate(odooDatetime);
    if (!d) return odooDatetime.split(' ')[0];
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const groupedLogs = useMemo(() => {
    const records = selectedEmpStats?.records || [];
    if (groupByMode === 'none') return [];

    const groups = new Map();
    records.forEach((att) => {
      const d = parseOdooDate(att.check_in);
      const dayKey = formatLocalDate(att.check_in);
      let key = dayKey;
      let label = dayKey;
      let subLabel = d ? d.toLocaleDateString('en-US', { weekday: 'long' }) : '';

      if (groupByMode === 'week' && d) {
        const start = new Date(d);
        const dayOfWeek = start.getDay();
        const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        start.setDate(start.getDate() + diffToMon);
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(start.getDate() + 6);

        const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
        key = startKey;
        const fmt = (dt) => dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        label = `Week of ${fmt(start)} – ${fmt(end)}, ${end.getFullYear()}`;
        subLabel = 'Mon – Sun';
      }

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          label,
          subLabel,
          items: [],
          totalHours: 0,
          daysSet: new Set(),
          firstCheckIn: att.check_in,
          lastCheckOut: att.check_out,
          hasActiveShift: !att.check_out,
        });
      }
      const g = groups.get(key);
      g.items.push(att);
      g.totalHours += Number(att.worked_hours || 0);
      g.daysSet.add(dayKey);
      if (att.check_in && (!g.firstCheckIn || att.check_in < g.firstCheckIn)) {
        g.firstCheckIn = att.check_in;
      }
      if (att.check_out && (!g.lastCheckOut || att.check_out > g.lastCheckOut)) {
        g.lastCheckOut = att.check_out;
      }
      if (!att.check_out) {
        g.hasActiveShift = true;
      }
    });

    return Array.from(groups.values());
  }, [selectedEmpStats?.records, groupByMode]);

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* VIEW A: SELECTED EMPLOYEE ATTENDANCE SHEET TIME LOGS */}
      {selectedEmployee && selectedEmpStats ? (
        <div className="space-y-4">
          {/* Top Control Bar: Back Button & Switch Employee */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedEmployeeId(null)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                <ArrowLeft size={15} />
                <span>All Employees</span>
              </button>

              <div className="flex items-center gap-2.5 pl-1">
                <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 font-black text-xs flex items-center justify-center shrink-0">
                  {selectedEmployee.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-black text-slate-900">{selectedEmployee.name}</h2>
                    {selectedEmpStats.isCurrentlyClockedIn && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                        Present
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Building2 size={11} />
                      {Array.isArray(selectedEmployee.department_id)
                        ? selectedEmployee.department_id[1]
                        : (selectedEmployee.department || 'Latitude Tech')}
                    </span>
                    {(selectedEmployee.work_email || selectedEmployee.email) && (
                      <span className="inline-flex items-center gap-1">
                        <Mail size={11} />
                        {selectedEmployee.work_email || selectedEmployee.email}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {setAttendanceMonth && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-medium">Month:</span>
                  <select
                    value={attendanceMonth}
                    onChange={(e) => setAttendanceMonth(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                  >
                    <option value="ALL">All Months</option>
                    {availableAttendanceMonths.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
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
          </div>

          {/* Top Summary Metrics for Selected Employee */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-black text-orange-700 uppercase tracking-wider block">
                  Total Present Days
                </span>
                <div className="text-2xl font-black text-slate-900 mt-1">
                  {selectedEmpStats.totalPresentDays} {selectedEmpStats.totalPresentDays === 1 ? 'Day' : 'Days'}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0 shadow-2xs">
                <UserCheck size={19} />
              </div>
            </div>

            <div className="p-4.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-black text-orange-700 uppercase tracking-wider block">
                  Leaves Taken
                </span>
                <div className="text-2xl font-black text-slate-900 mt-1">
                  {selectedEmpStats.leavesTaken ?? selectedEmpStats.totalTaken ?? 0}{' '}
                  {(selectedEmpStats.leavesTaken ?? selectedEmpStats.totalTaken ?? 0) === 1 ? 'Day' : 'Days'}
                </div>
                {selectedEmpStats.wfhTaken > 0 && (
                  <span className="text-[11px] font-medium text-slate-500 mt-0.5 block">
                    {selectedEmpStats.wfhTaken}d WFH
                  </span>
                )}
              </div>
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0 shadow-2xs">
                <CalendarOff size={19} />
              </div>
            </div>

            <div className="p-4.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-black text-orange-700 uppercase tracking-wider block">
                  Average Working Hours
                </span>
                <div className="text-2xl font-black text-slate-900 mt-1">
                  {selectedEmpStats.avgHours} hrs
                </div>
                <span className="text-[11px] font-medium text-slate-500 mt-0.5 block">
                  {selectedEmpStats.totalLogs} logs
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0 shadow-2xs">
                <Clock size={19} />
              </div>
            </div>
          </div>

          {/* Individual Attendance Sheet Time Logs */}
          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
              <div>
                <h3 className="text-sm font-black text-slate-900">Attendance Sheet Time Logs</h3>
                <p className="text-[11px] text-slate-500">
                  {selectedEmpStats.totalPresentDays} days present • Avg {selectedEmpStats.avgHours} hrs/day
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200">
                  {[
                    { id: 'day', label: 'Group by Day' },
                    { id: 'week', label: 'Group by Week' },
                    { id: 'none', label: 'All Logs' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setGroupByMode(opt.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        groupByMode === opt.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-orange-700 bg-orange-50 px-3 py-1 rounded-full border border-orange-200">
                  {selectedEmpStats.records.length} Shift Logs
                </span>
              </div>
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
                        <Clock size={30} className="mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold text-slate-600">No attendance logs found for this employee</p>
                      </td>
                    </tr>
                  ) : groupByMode !== 'none' ? (
                    groupedLogs.map((grp) => (
                      <tr key={grp.key} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-3.5 font-bold text-slate-900">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Calendar size={14} className="text-[#F28C28]" />
                            <span>{grp.label}</span>
                            {grp.subLabel && (
                              <span className="text-[11px] font-medium text-slate-500">
                                ({grp.subLabel})
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-700">
                          {groupByMode === 'day' ? formatLocalTime(grp.firstCheckIn) : '—'}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-700">
                          {groupByMode === 'day' ? (
                            grp.hasActiveShift ? (
                              <span className="text-orange-700 font-bold bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200">
                                Currently In Office
                              </span>
                            ) : (
                              formatLocalTime(grp.lastCheckOut)
                            )
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-slate-900">
                          {formatDuration(grp.totalHours)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                            {grp.items.length} {grp.items.length === 1 ? 'punch' : 'punches'}
                            {groupByMode === 'week' ? ` • ${grp.daysSet.size}d` : ''}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right text-[11px] font-semibold text-slate-500">
                          {groupByMode === 'day' ? 'Daily Total' : 'Weekly Total'}
                        </td>
                      </tr>
                    ))
                  ) : (
                    selectedEmpStats.records.map((att) => {
                      const isClockedIn = !att.check_out;
                      const dateStr = formatLocalDate(att.check_in);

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
                            {formatLocalTime(att.check_in)}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-slate-700">
                            {att.check_out ? (
                              formatLocalTime(att.check_out)
                            ) : (
                              <span className="text-orange-700 font-bold bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200">
                                Currently In Office
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono font-bold text-slate-800">
                            {isClockedIn ? 'In Progress' : formatDuration(att.worked_hours)}
                          </td>
                          <td className="px-4 py-3.5">
                            {isClockedIn ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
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
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold text-orange-700 bg-orange-50 hover:bg-orange-100 transition-colors cursor-pointer border border-orange-200"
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
        /* VIEW B: DIRECT OPEN INDIVIDUAL EMPLOYEE ATTENDANCE SHEET GRID */
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 flex items-center justify-center font-bold">
                <Clock size={18} />
              </div>
              <h3 className="text-sm font-black text-slate-900">
                Employee Attendance Sheets ({filteredEmployees.length})
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              {setAttendanceMonth && (
                <select
                  value={attendanceMonth}
                  onChange={(e) => setAttendanceMonth(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:border-orange-400"
                >
                  <option value="ALL">All Months</option>
                  {availableAttendanceMonths.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              )}
              <div className="relative flex-1 sm:w-72">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={attendanceSearchQuery}
                  onChange={(e) => setAttendanceSearchQuery(e.target.value)}
                  placeholder="Search employee by name..."
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder:text-slate-400 focus:bg-white focus:border-orange-400 transition-colors"
                />
                {attendanceSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setAttendanceSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEmployees.length === 0 ? (
              <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
                No employees match your search.
              </div>
            ) : (
              filteredEmployees.map((emp) => {
                const stats = getEmployeeStats(emp.id);
                const deptName = Array.isArray(emp.department_id)
                  ? emp.department_id[1]
                  : (emp.department || 'Latitude Tech');

                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => setSelectedEmployeeId(emp.id)}
                    className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-orange-300 hover:shadow-sm transition-all text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 font-black text-sm flex items-center justify-center shrink-0">
                        {emp.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 truncate group-hover:text-orange-700">
                            {emp.name}
                          </span>
                          {stats.isCurrentlyClockedIn && (
                            <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse shrink-0" title="Clocked In" />
                          )}
                        </div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">{deptName}</div>
                        <div className="text-xs font-semibold text-slate-400 mt-1">
                          {stats.totalLogs} logs • {stats.avgHours}h avg
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-slate-400 group-hover:text-orange-600 shrink-0" />
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
