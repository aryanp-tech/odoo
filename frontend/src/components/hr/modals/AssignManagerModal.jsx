// src/components/hr/modals/AssignManagerModal.jsx
// Focused HR modal to assign a Reporting Manager or Team Leader to an employee

import React, { useState, useEffect } from 'react';
import { X, UserCheck, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getManagerAndTeamLeadOptions,
  updateEmployee,
} from '../../../services/employeeService';
import { callOdooKw } from '../../../services/api/apiSlice';

export default function AssignManagerModal({
  isOpen,
  employee,
  onClose,
  onAssigned,
}) {
  const [managerId, setManagerId] = useState('');
  const [managerName, setManagerName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const managerOptions = employee
    ? getManagerAndTeamLeadOptions(employee.employee_id || employee.id)
    : [];

  useEffect(() => {
    if (employee) {
      const opts = getManagerAndTeamLeadOptions(employee.employee_id || employee.id);
      const matched =
        opts.find((m) => String(m.employee_id || m.id) === String(employee.managerId)) ||
        opts.find((m) => (m.name || '').toLowerCase() === (employee.manager || '').toLowerCase());
      setManagerId(
        matched
          ? String(matched.employee_id || matched.id)
          : employee.managerId
          ? String(employee.managerId)
          : ''
      );
      setManagerName(employee.manager || '');
    }
  }, [employee]);

  if (!isOpen || !employee) return null;

  const isDirectToHr = ['team_lead', 'project_manager'].includes(employee.role);

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const nextMgrId = managerId ? Number(managerId) : null;
      const res = await updateEmployee(employee.id, {
        managerId: nextMgrId,
        manager: managerName,
      });

      // Fallback direct Odoo write if employee was not yet in local registry
      if (!res.success && employee.employee_id) {
        await callOdooKw('hr.employee', 'write', [
          [Number(employee.employee_id)],
          { parent_id: nextMgrId || false },
        ]);
      }

      toast.success(
        managerName
          ? `Assigned "${managerName}" as Reporting Manager for ${employee.name}`
          : `Cleared Reporting Manager for ${employee.name}`
      );
      if (onAssigned) onAssigned();
      onClose();
    } catch (err) {
      console.error('Failed to assign manager:', err);
      toast.error('Failed to assign Reporting Manager');
    } finally {
      setIsSaving(false);
    }
  };

  const hasMatchedOption = managerOptions.some(
    (m) => String(m.employee_id || m.id) === String(managerId)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 bg-[#FDF1E6] border-b border-[#F5D5B8] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white border border-orange-200 text-orange-600 flex items-center justify-center">
              <UserCheck size={18} />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Assign Reporting Manager
              </h3>
              <p className="text-[11px] font-medium text-slate-600">
                {employee.name} • {employee.job_title || 'Employee'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white/70 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          {isDirectToHr && (
            <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-[11px] font-medium text-orange-900">
              This user is a <strong>{employee.roleLabel || employee.role}</strong>. Their PMS reviews automatically route directly to HR.
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Reporting Manager / Team Lead
            </label>
            <select
              value={managerId}
              onChange={(e) => {
                const val = e.target.value;
                setManagerId(val);
                const found = managerOptions.find(
                  (m) => String(m.employee_id || m.id) === String(val)
                );
                setManagerName(found ? found.name : '');
              }}
              className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
            >
              <option value="">-- Unassigned (HR / Leadership) --</option>
              {!hasMatchedOption && managerName && managerName !== 'Leadership Board' && (
                <option value={managerId || ''}>{managerName} (Current)</option>
              )}
              {managerOptions.map((m) => (
                <option key={m.employee_id || m.id} value={m.employee_id || m.id}>
                  {m.name} ({m.roleLabel})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Normal employees&apos; PMS reviews will be routed to the selected Manager or Team Lead.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <Save size={13} />
              <span>{isSaving ? 'Saving...' : 'Save Assignment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
