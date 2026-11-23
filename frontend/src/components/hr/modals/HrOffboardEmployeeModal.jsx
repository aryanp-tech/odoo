// src/components/hr/modals/HrOffboardEmployeeModal.jsx
// Modal for HR Admin to initiate employee offboarding (Resignation, Termination/Fired)

import React, { useState } from 'react';
import {
  X,
  UserMinus,
  AlertTriangle,
  Calendar,
  Laptop,
  CheckCircle2,
  Lock,
  ShieldAlert,
  Send,
  FileText,
  User,
  ArrowRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  createOffboardingRecord,
  deactivateEmployeeInOdoo,
} from '../../../services/employeeService';

const DEFAULT_ASSETS = [
  { id: 'a1', name: 'Company Laptop & Power Adapter', returned: false },
  { id: 'a2', name: 'External Monitor & HDMI Cables', returned: false },
  { id: 'a3', name: 'Office ID Badge & RFID Door Keycard', returned: false },
  { id: 'a4', name: 'Company SIM Card / Mobile Device', returned: false },
  { id: 'a5', name: 'Hardware 2FA Security Key (YubiKey)', returned: false },
];

export default function HrOffboardEmployeeModal({
  isOpen,
  onClose,
  employees = [],
  onOffboardingInitiated,
}) {
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [offboardType, setOffboardType] = useState('resignation'); // 'resignation' | 'termination'
  const [noticeDate, setNoticeDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [lastWorkingDay, setLastWorkingDay] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [reason, setReason] = useState('');
  const [handoverPerson, setHandoverPerson] = useState('');
  const [assets, setAssets] = useState(DEFAULT_ASSETS);
  const [immediateDeactivate, setImmediateDeactivate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const selectedEmployee = employees.find(
    (e) => String(e.id) === String(selectedEmpId) || String(e.employee_id) === String(selectedEmpId)
  );

  const toggleAsset = (assetId) => {
    setAssets((prev) =>
      prev.map((a) => (a.id === assetId ? { ...a, returned: !a.returned } : a))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedEmpId) {
      toast.error('Please select an employee to offboard');
      return;
    }
    if (!reason.trim()) {
      toast.error('Please provide a reason or exit notes');
      return;
    }

    setIsSubmitting(true);
    try {
      const empName = selectedEmployee ? selectedEmployee.name : 'Employee';
      const empEmail = selectedEmployee?.work_email || selectedEmployee?.email || '';
      const empDept = Array.isArray(selectedEmployee?.department_id)
        ? selectedEmployee.department_id[1]
        : selectedEmployee?.department || 'Latitude TechnoLabs';
      const empJob = selectedEmployee?.job_title || 'Employee';

      // 1. Create Offboarding Record
      const offboardRecord = createOffboardingRecord({
        employeeId: selectedEmployee?.id || selectedEmployee?.employee_id,
        employeeName: empName,
        email: empEmail,
        jobTitle: empJob,
        department: empDept,
        type: offboardType,
        noticeDate,
        lastWorkingDay,
        reason: reason.trim(),
        handoverPerson: handoverPerson.trim() || 'Assigned Lead',
        assets,
        immediateDeactivate,
      });

      // 2. If immediate deactivation is checked, revoke access in Odoo
      if (immediateDeactivate) {
        await deactivateEmployeeInOdoo(
          selectedEmployee?.employee_id || selectedEmployee?.id,
          selectedEmployee?.user_id ? selectedEmployee.user_id[0] : selectedEmployee?.id
        );
        toast.success(`Access revoked in Odoo for ${empName}`);
      }

      toast.success(
        `Offboarding process initiated for ${empName} (${offboardType === 'resignation' ? 'Resignation' : 'Termination'}).`
      );

      if (onOffboardingInitiated) {
        onOffboardingInitiated(offboardRecord);
      }
      onClose();
    } catch (err) {
      console.error('Failed to initiate offboarding:', err);
      toast.error('Failed to record offboarding in Odoo');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full my-6 flex flex-col max-h-[92vh] overflow-hidden text-slate-900 font-sans">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#FCE1E4] via-[#FADBD8] to-[#EAECEE] p-5 sm:p-6 flex items-center justify-between border-b border-rose-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white shadow-2xs flex items-center justify-center text-rose-800">
              <UserMinus size={20} className="text-rose-800" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Initiate Employee Offboarding
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Manage resignation or termination, asset recovery, and system access revocation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-black/5 hover:bg-black/10 text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Section 1: Employee Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Select Employee to Offboard <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
            >
              <option value="">-- Choose Employee from Active Staff --</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.job_title || 'Staff'}) •{' '}
                  {Array.isArray(emp.department_id) ? emp.department_id[1] : (emp.department || 'General')}
                </option>
              ))}
            </select>
          </div>

          {/* Section 2: Offboarding Type (Resignation vs Termination) */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Offboarding Reason / Type <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setOffboardType('resignation')}
                className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                  offboardType === 'resignation'
                    ? 'border-amber-400 bg-[#FCF3CF] text-slate-900 font-bold shadow-xs'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black">Employee Resignation</span>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                    Voluntary
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Employee resigned to pursue other opportunities or personal relocation.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setOffboardType('termination')}
                className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                  offboardType === 'termination'
                    ? 'border-rose-400 bg-[#FCE1E4] text-slate-900 font-bold shadow-xs'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black">Termination / Fired</span>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800">
                    Involuntary
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Company termination, contract end, performance release, or breach.
                </p>
              </button>
            </div>
          </div>

          {/* Section 3: Notice & Last Working Day */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Notice / Decision Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={noticeDate}
                onChange={(e) => setNoticeDate(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Last Working Day (LWD) <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={lastWorkingDay}
                onChange={(e) => setLastWorkingDay(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
              />
            </div>
          </div>

          {/* Section 4: Handover Person & Exit Reason */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Knowledge Transfer / Handover Person
              </label>
              <input
                type="text"
                placeholder="e.g. Lead Engineer / Team Lead"
                value={handoverPerson}
                onChange={(e) => setHandoverPerson(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Exit Reason &amp; HR Notes <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                placeholder="Provide notes regarding exit interview, performance reasons, relocation, or severance terms..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-hidden focus:bg-white focus:border-slate-400 placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Section 5: Asset Recovery Checklist */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Company Assets Recovery Checklist
            </label>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              {assets.map((asset) => (
                <label
                  key={asset.id}
                  className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={asset.returned}
                    onChange={() => toggleAsset(asset.id)}
                    className="w-4 h-4 rounded-md border-slate-300 text-rose-600 focus:ring-0 cursor-pointer"
                  />
                  <span
                    className={`text-xs ${
                      asset.returned
                        ? 'text-slate-400 line-through font-medium'
                        : 'text-slate-800 font-bold'
                    }`}
                  >
                    {asset.name}
                  </span>
                  {asset.returned && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md ml-auto">
                      Returned
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>

          {/* Section 6: System Access Revocation */}
          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={immediateDeactivate}
                onChange={(e) => setImmediateDeactivate(e.target.checked)}
                className="w-4 h-4 rounded-md border-slate-300 text-rose-600 focus:ring-0 mt-0.5 cursor-pointer"
              />
              <div>
                <span className="text-xs font-black text-rose-950 block">
                  Immediately Revoke System &amp; Portal Access
                </span>
                <span className="text-[11px] text-rose-800 leading-snug block mt-0.5">
                  Deactivates the employee user account in Odoo 14 (`active: false`), blocking login immediately. (Leave unchecked if employee should retain access until their Last Working Day).
                </span>
              </div>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              <span>{isSubmitting ? 'Processing...' : 'Initiate Offboarding Process'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
