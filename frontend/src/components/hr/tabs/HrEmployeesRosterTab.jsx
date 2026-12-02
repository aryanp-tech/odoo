// src/components/hr/tabs/HrEmployeesRosterTab.jsx
// Dedicated HR Roster Page: Cleanly filter between Current Employees and Past Employees, Department Wise filter & Search

import React, { useState, useMemo } from 'react';
import {
  Users,
  UserCheck,
  UserMinus,
  Search,
  Building2,
  Mail,
  BarChart3,
  Clock,
  Calendar,
  X,
} from 'lucide-react';
import {
  SYSTEM_ROLES,
  getAllEmployees,
  isCurrentEmployee,
} from '../../../services/employeeService';
import HrHeroShell from '../HrHeroShell';

export default function HrEmployeesRosterTab({
  employees = [],
  departments = [],
  onOpenEmployeeAttendance,
  onOpenAnalytics,
  headerTitle = 'Current & Past Employees',
  onSync,
  isLoading = false,
}) {
  const [scopeFilter, setScopeFilter] = useState('current'); // 'current' | 'past'
  const [deptFilter, setDeptFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const localRegistry = useMemo(() => getAllEmployees(), [employees]);

  const resolveLocalEmp = (emp) => {
    const emailLower = (emp.work_email || emp.email || '').toLowerCase();
    return localRegistry.find(
      (l) =>
        String(l.employee_id) === String(emp.id) ||
        String(l.id) === String(emp.id) ||
        (emailLower && (l.email || '').toLowerCase() === emailLower)
    );
  };

  const currentEmployees = useMemo(() => employees.filter(isCurrentEmployee), [employees]);
  const pastEmployees = useMemo(() => employees.filter((e) => !isCurrentEmployee(e)), [employees]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const isCurr = isCurrentEmployee(emp);
      if (scopeFilter === 'current' && !isCurr) return false;
      if (scopeFilter === 'past' && isCurr) return false;

      if (deptFilter !== 'all') {
        const deptName = Array.isArray(emp.department_id)
          ? emp.department_id[1]
          : (emp.department || '');
        if (deptName !== deptFilter) return false;
      }

      if (appliedSearch.trim()) {
        const q = appliedSearch.toLowerCase().trim();
        const deptName = Array.isArray(emp.department_id)
          ? emp.department_id[1]
          : (emp.department || '');
        const haystack = [
          emp.name,
          emp.work_email || emp.email,
          emp.job_title,
          emp.roleLabel,
          deptName,
          emp.exitReason,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [employees, scopeFilter, deptFilter, appliedSearch]);

  const deptOptions = useMemo(() => {
    const names = new Set();
    departments.forEach((d) => {
      if (d?.name) names.add(d.name);
    });
    employees.forEach((e) => {
      const dName = Array.isArray(e.department_id) ? e.department_id[1] : e.department;
      if (dName) names.add(dName);
    });
    return Array.from(names).sort();
  }, [departments, employees]);

  const getRoleBadge = (emp) => {
    const roleId = emp.role || 'employee';
    const roleObj = SYSTEM_ROLES.find((r) => r.id === roleId);
    const label = emp.roleLabel || roleObj?.label || emp.job_title || 'Standard Employee';
    const colorCls = roleObj?.badgeColor || 'bg-orange-50 text-orange-700 border-orange-200';
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${colorCls}`}>
        {label}
      </span>
    );
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(searchInput);
  };

  const handleSearchInputChange = (val) => {
    setSearchInput(val);
    setAppliedSearch(val);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* 1. Header + Toolbar in ONE Orange Hero Container */}
      <HrHeroShell title={headerTitle} onSync={onSync} isLoading={isLoading}>
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Only 2 Filters: Current Employees vs Past Employees */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setScopeFilter('current')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              scopeFilter === 'current'
                ? 'bg-orange-50 text-orange-800 border-orange-300 shadow-2xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white'
            }`}
          >
            <UserCheck size={14} />
            <span>Current Employees ({currentEmployees.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setScopeFilter('past')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              scopeFilter === 'past'
                ? 'bg-slate-100 text-slate-800 border-slate-300 shadow-2xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white'
            }`}
          >
            <UserMinus size={14} />
            <span>Past Employees ({pastEmployees.length})</span>
          </button>
        </div>

        {/* Department Wise Filter & Search Input + Search Button */}
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer max-w-[190px] truncate"
          >
            <option value="all">All Departments</option>
            {deptOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => handleSearchInputChange(e.target.value)}
              placeholder="Search employee name, email..."
              className="w-full pl-8 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:bg-white focus:border-orange-400"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setAppliedSearch('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Search size={13} />
            <span>Search</span>
          </button>
        </form>
      </div>
      </HrHeroShell>

      {/* 2. Roster Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Department &amp; Title</th>
                <th className="py-3 px-4">Reporting Manager</th>
                <th className="py-3 px-4">Employment Status</th>
                {scopeFilter === 'past' && <th className="py-3 px-4">Exit Details</th>}
                <th className="py-3 px-4 text-right">Records</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={scopeFilter === 'past' ? 7 : 6} className="py-12 text-center text-slate-400">
                    <Users size={28} className="mx-auto mb-2 text-slate-300" />
                    <p className="font-semibold text-slate-600">
                      No {scopeFilter === 'past' ? 'past' : 'current'} employees match your filters
                    </p>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const isCurr = isCurrentEmployee(emp);
                  const deptName = Array.isArray(emp.department_id)
                    ? emp.department_id[1]
                    : (emp.department || 'Latitude Techno Labs');
                  const email = emp.work_email || emp.email || '';

                  return (
                    <tr
                      key={`${emp.id}-${email || emp.name}`}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl font-black text-xs flex items-center justify-center shrink-0 border ${
                              isCurr
                                ? 'bg-orange-50 text-orange-700 border-orange-200'
                                : 'bg-slate-100 text-slate-800 border-slate-200'
                            }`}
                          >
                            {(emp.name || 'EM').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{emp.name}</div>
                            {email && (
                              <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                                <Mail size={11} className="shrink-0 text-slate-400" />
                                <span className="truncate">{email}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">{getRoleBadge(emp)}</td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 flex items-center gap-1">
                          <Building2 size={12} className="text-slate-400 shrink-0" />
                          <span className="truncate max-w-[160px]">{deptName}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {emp.job_title || 'Employee'}
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-xs">
                        {(() => {
                          const localMatch = resolveLocalEmp(emp);
                          const empRole = emp.role || localMatch?.role || 'employee';
                          const mgrName = Array.isArray(emp.parent_id)
                            ? emp.parent_id[1]
                            : (emp.manager || localMatch?.manager || '');
                          if (['team_lead', 'project_manager'].includes(empRole)) {
                            return (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                Direct to HR
                              </span>
                            );
                          }
                          return mgrName && mgrName !== 'Leadership Board' ? (
                            <span className="font-semibold text-slate-800">{mgrName}</span>
                          ) : (
                            <span className="text-slate-400 italic">Unassigned</span>
                          );
                        })()}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {isCurr ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                            Current Employee
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                            Past Employee
                          </span>
                        )}
                      </td>

                      {scopeFilter === 'past' && (
                        <td className="py-3 px-4 text-[11px] text-slate-600">
                          {!isCurr ? (
                            <div className="space-y-0.5">
                              {emp.leftDate && (
                                <div className="flex items-center gap-1 font-semibold text-slate-800">
                                  <Calendar size={11} />
                                  <span>Left: {emp.leftDate}</span>
                                </div>
                              )}
                              <div className="text-slate-500 truncate max-w-[180px]">
                                {emp.exitType ? `${emp.exitType.toUpperCase()}` : 'Offboarded'}
                                {emp.exitReason ? ` • ${emp.exitReason}` : ''}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 font-medium">Active Payroll</span>
                          )}
                        </td>
                      )}

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {onOpenEmployeeAttendance && (
                            <button
                              type="button"
                              onClick={() => onOpenEmployeeAttendance(emp.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200/70 border border-slate-200 cursor-pointer"
                            >
                              <Clock size={12} />
                              <span>Logs</span>
                            </button>
                          )}
                          {onOpenAnalytics && isCurr && (
                            <button
                              type="button"
                              onClick={() => onOpenAnalytics(emp.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200 cursor-pointer"
                            >
                              <BarChart3 size={12} />
                              <span>Analytics</span>
                            </button>
                          )}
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
