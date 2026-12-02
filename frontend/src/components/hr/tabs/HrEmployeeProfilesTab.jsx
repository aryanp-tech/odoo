// src/components/hr/tabs/HrEmployeeProfilesTab.jsx
// Dedicated HR Employee Profiles Workspace: View all employee profiles, edit profile details, and assign Reporting Manager / Team Lead.

import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Search,
  Save,
  UserCheck,
  Building2,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getAllEmployees,
  getAvailableDepartments,
  saveCustomDepartment,
  getManagerAndTeamLeadOptions,
  isCurrentEmployee,
  updateEmployee,
} from '../../../services/employeeService';
import { callOdooKw } from '../../../services/api/apiSlice';
import HrHeroShell from '../HrHeroShell';

export default function HrEmployeeProfilesTab({
  employees = [],
  departments = [],
  onSync,
  isLoading = false,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [selectedEmpKey, setSelectedEmpKey] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Editable profile fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [department, setDepartment] = useState('PHP');
  const [customDepartment, setCustomDepartment] = useState('');
  const [workMobile, setWorkMobile] = useState('');
  const [workPhone, setWorkPhone] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [workingType, setWorkingType] = useState('Hybrid (Full-Time)');
  const [managerId, setManagerId] = useState('');
  const [managerName, setManagerName] = useState('');

  const localRegistry = useMemo(() => getAllEmployees(), [employees]);

  const normalizedEmployees = useMemo(() => {
    return employees
      .filter(isCurrentEmployee)
      .map((emp) => {
        const emailLower = (emp.work_email || emp.email || '').toLowerCase();
        const uid = Array.isArray(emp.user_id) ? emp.user_id[0] : null;
        const localMatch =
          (emailLower && localRegistry.find((l) => (l.email || '').toLowerCase() === emailLower)) ||
          localRegistry.find((l) => String(l.employee_id) === String(emp.id)) ||
          (uid && localRegistry.find((l) => String(l.id) === String(uid))) ||
          null;
        const deptName = Array.isArray(emp.department_id)
          ? emp.department_id[1]
          : (emp.department || localMatch?.department || 'General');
        const mgrId = Array.isArray(emp.parent_id)
          ? emp.parent_id[0]
          : (localMatch?.managerId || null);
        const mgrName = Array.isArray(emp.parent_id)
          ? emp.parent_id[1]
          : (emp.manager || localMatch?.manager || '');

        const displayName = emp.name || localMatch?.name || 'Employee';
        const initials = displayName
          .split(' ')
          .filter(Boolean)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);

        return {
          key: String(emp.id),
          odooEmpId: emp.id,
          userId: localMatch?.id || uid || emp.id,
          name: displayName,
          email: emp.work_email || emp.email || localMatch?.email || '',
          job_title: emp.job_title || localMatch?.job_title || '',
          department: deptName,
          workMobile: emp.mobile_phone || localMatch?.workMobile || '',
          workPhone: emp.work_phone || localMatch?.workPhone || '',
          workLocation: emp.work_location || localMatch?.location || 'Ahmedabad HQ',
          workingType: localMatch?.workingType || 'Hybrid (Full-Time)',
          role: emp.role || localMatch?.role || 'employee',
          roleLabel: localMatch?.roleLabel || emp.job_title || 'Standard Employee',
          managerId: mgrId,
          manager: mgrName,
          avatar_initials: initials || localMatch?.avatar_initials || 'EM',
        };
      });
  }, [employees, localRegistry]);

  const departmentList = useMemo(() => {
    return getAvailableDepartments([
      ...departments.map((d) => (typeof d === 'string' ? d : d?.name)).filter(Boolean),
      ...normalizedEmployees.map((e) => e.department),
    ]);
  }, [departments, normalizedEmployees]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return normalizedEmployees.filter((emp) => {
      if (deptFilter !== 'all' && emp.department !== deptFilter) return false;
      if (q) {
        return (
          emp.name.toLowerCase().includes(q) ||
          emp.email.toLowerCase().includes(q) ||
          emp.job_title.toLowerCase().includes(q) ||
          emp.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [normalizedEmployees, deptFilter, searchQuery]);

  const selectedEmployee = useMemo(() => {
    if (selectedEmpKey) {
      const found = normalizedEmployees.find((e) => e.key === selectedEmpKey);
      if (found) return found;
    }
    return filteredEmployees[0] || normalizedEmployees[0] || null;
  }, [selectedEmpKey, normalizedEmployees, filteredEmployees]);

  useEffect(() => {
    if (!selectedEmployee) return;
    setName(selectedEmployee.name || '');
    setEmail(selectedEmployee.email || '');
    setJobTitle(selectedEmployee.job_title || '');
    setDepartment(selectedEmployee.department || departmentList[0] || 'PHP');
    setCustomDepartment('');
    setWorkMobile(selectedEmployee.workMobile || '');
    setWorkPhone(selectedEmployee.workPhone || '');
    setWorkLocation(selectedEmployee.workLocation || '');
    setWorkingType(selectedEmployee.workingType || 'Hybrid (Full-Time)');

    const opts = getManagerAndTeamLeadOptions(selectedEmployee.odooEmpId, normalizedEmployees);
    const getMgrOptId = (m) => m.odooEmpId || m.employee_id || m.id;
    const matched =
      opts.find((m) => String(getMgrOptId(m)) === String(selectedEmployee.managerId)) ||
      opts.find((m) => (m.name || '').toLowerCase() === (selectedEmployee.manager || '').toLowerCase());
    setManagerId(
      matched
        ? String(getMgrOptId(matched))
        : selectedEmployee.managerId
        ? String(selectedEmployee.managerId)
        : ''
    );
    setManagerName(selectedEmployee.manager || '');
  }, [selectedEmployee, departmentList]);

  const managerOptions = selectedEmployee
    ? getManagerAndTeamLeadOptions(selectedEmployee.odooEmpId, normalizedEmployees)
    : [];

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!selectedEmployee) return;
    if (!name.trim()) {
      toast.error('Please enter employee name');
      return;
    }

    const finalDepartment =
      department === '__NEW__' ? customDepartment.trim() : department;
    if (!finalDepartment) {
      toast.error('Please enter a department name');
      return;
    }
    if (department === '__NEW__') {
      saveCustomDepartment(finalDepartment);
    }

    setIsSaving(true);
    try {
      const nextMgrId = managerId ? Number(managerId) : null;
      const res = await updateEmployee(selectedEmployee.userId, {
        odooEmpId: selectedEmployee.odooEmpId,
        originalEmail: selectedEmployee.email,
        name: name.trim(),
        email: email.trim(),
        job_title: jobTitle.trim(),
        department: finalDepartment,
        workMobile: workMobile.trim(),
        workPhone: workPhone.trim(),
        location: workLocation.trim(),
        workingType,
        managerId: nextMgrId,
        manager: managerName,
      });

      // Also update Odoo hr.employee directly so mobile/location/parent_id stay in sync
      if (selectedEmployee.odooEmpId) {
        try {
          await callOdooKw('hr.employee', 'write', [
            [Number(selectedEmployee.odooEmpId)],
            {
              name: name.trim(),
              work_email: email.trim(),
              job_title: jobTitle.trim(),
              mobile_phone: workMobile.trim(),
              work_phone: workPhone.trim(),
              work_location: workLocation.trim(),
              parent_id: nextMgrId || false,
            },
          ]);
        } catch (odooErr) {
          console.warn('Odoo hr.employee profile sync warning:', odooErr);
        }
      }

      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(`Profile updated for ${name.trim()}`);
        if (onSync) await onSync();
      }
    } catch (err) {
      console.error('Failed to save profile:', err);
      toast.error('Failed to update employee profile');
    } finally {
      setIsSaving(false);
    }
  };

  const isDirectToHr =
    selectedEmployee && ['team_lead', 'project_manager'].includes(selectedEmployee.role);

  return (
    <div className="space-y-6">
      <HrHeroShell
        icon={Users}
        title="Employee Profiles"
        subtitle="View and edit employee profiles, departments, and assign Reporting Managers / Team Leaders."
        badge={`${normalizedEmployees.length} Active Staff`}
        actions={
          onSync && (
            <button
              type="button"
              onClick={onSync}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-slate-900 border border-[#E2E8F0] hover:bg-slate-50 shadow-2xs cursor-pointer"
            >
              <RefreshCw size={13} className={isLoading ? 'animate-spin text-[#F28C28]' : 'text-[#F28C28]'} />
              <span>Sync</span>
            </button>
          )
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#F28C28]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search employee by name, email, or title..."
              className="w-full pl-9 pr-3 py-2 rounded-xl text-xs font-semibold bg-white border border-[#E2E8F0] text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-slate-400"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-[#E2E8F0] text-slate-900 focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Departments</option>
            {departmentList.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </HrHeroShell>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Employee List */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Employees ({filteredEmployees.length})
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              Select to edit profile
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
            {filteredEmployees.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No employees match your filter.
              </div>
            ) : (
              filteredEmployees.map((emp) => {
                const isSelected = selectedEmployee?.key === emp.key;
                const empDirectToHr = ['team_lead', 'project_manager'].includes(emp.role);
                return (
                  <button
                    key={emp.key}
                    type="button"
                    onClick={() => setSelectedEmpKey(emp.key)}
                    className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#FDF1E6]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white border border-orange-200 text-orange-600 font-black text-xs flex items-center justify-center shrink-0">
                        {emp.avatar_initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900 truncate">
                          {emp.name}
                        </div>
                        <div className="text-[11px] font-medium text-slate-600 truncate">
                          {emp.job_title || emp.roleLabel} • {emp.department}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-500 mt-0.5 truncate">
                          {empDirectToHr
                            ? 'PMS: Direct to HR'
                            : `Manager: ${emp.manager && emp.manager !== 'Leadership Board' ? emp.manager : 'Unassigned'}`}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Selected Employee Profile Editor */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
          {!selectedEmployee ? (
            <div className="p-12 text-center text-xs text-slate-400">
              Select an employee from the left to view and update their profile.
            </div>
          ) : (
            <form onSubmit={handleSaveProfile}>
              <div className="px-6 py-5 bg-[#FDF1E6] border-b border-[#F5D5B8] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-orange-200 text-orange-600 font-black text-sm flex items-center justify-center shrink-0">
                    {selectedEmployee.avatar_initials}
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      {selectedEmployee.name}
                    </h3>
                    <p className="text-xs font-semibold text-slate-600">
                      {selectedEmployee.roleLabel} • {selectedEmployee.department}
                    </p>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50 cursor-pointer"
                >
                  <Save size={14} />
                  <span>{isSaving ? 'Saving...' : 'Save Profile'}</span>
                </button>
              </div>

              <div className="p-6 space-y-5">
                {isDirectToHr && (
                  <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-xs font-medium text-orange-900">
                    <strong>{selectedEmployee.roleLabel}</strong> PMS reviews automatically go directly to HR.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <Mail size={12} className="text-[#F28C28]" />
                      <span>Work Email</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <Briefcase size={12} className="text-[#F28C28]" />
                      <span>Job Title / Designation</span>
                    </label>
                    <input
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <Building2 size={12} className="text-[#F28C28]" />
                      <span>Department</span>
                    </label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-500 cursor-pointer"
                    >
                      {departmentList.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                      <option value="__NEW__">+ Add New Department...</option>
                    </select>
                    {department === '__NEW__' && (
                      <input
                        type="text"
                        value={customDepartment}
                        onChange={(e) => setCustomDepartment(e.target.value)}
                        placeholder="Enter new department name..."
                        className="mt-2 w-full text-xs font-semibold text-slate-900 bg-white border border-orange-300 rounded-xl px-3.5 py-2 focus:outline-hidden focus:border-orange-500"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <UserCheck size={12} className="text-[#F28C28]" />
                      <span>Reporting Manager / Team Lead</span>
                    </label>
                    <select
                      value={managerId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setManagerId(val);
                        const found = managerOptions.find(
                          (m) => String(m.odooEmpId || m.employee_id || m.id) === String(val)
                        );
                        setManagerName(found ? found.name : '');
                      }}
                      className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-500 cursor-pointer"
                    >
                      <option value="">-- Unassigned (HR / Leadership) --</option>
                      {!managerOptions.some((m) => String(m.odooEmpId || m.employee_id || m.id) === String(managerId)) &&
                        managerName &&
                        managerName !== 'Leadership Board' && (
                          <option value={managerId || ''}>{managerName} (Current)</option>
                        )}
                      {managerOptions.map((m) => {
                        const optId = m.odooEmpId || m.employee_id || m.id;
                        return (
                          <option key={optId} value={optId}>
                            {m.name} ({m.roleLabel})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Working Type
                    </label>
                    <select
                      value={workingType}
                      onChange={(e) => setWorkingType(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-500 cursor-pointer"
                    >
                      <option value="Hybrid (Full-Time)">Hybrid (Full-Time)</option>
                      <option value="Full-Time On-Site">Full-Time On-Site</option>
                      <option value="Remote">Remote</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <Phone size={12} className="text-[#F28C28]" />
                      <span>Work Mobile</span>
                    </label>
                    <input
                      type="text"
                      value={workMobile}
                      onChange={(e) => setWorkMobile(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Work Phone
                    </label>
                    <input
                      type="text"
                      value={workPhone}
                      onChange={(e) => setWorkPhone(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <MapPin size={12} className="text-[#F28C28]" />
                      <span>Work Location</span>
                    </label>
                    <input
                      type="text"
                      value={workLocation}
                      onChange={(e) => setWorkLocation(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
