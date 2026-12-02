// src/components/hr/tabs/HrOnboardingTab.jsx
// Dedicated Tab in HR Management Workspace for Employee Onboarding & Offboarding Lifecycle

import React, { useState, useMemo } from 'react';
import {
  UserPlus,
  UserMinus,
  Mail,
  CheckCircle2,
  Clock,
  Lock,
  Eye,
  ShieldAlert,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getOnboardingRecords,
  updateOnboardingRecord,
  getOffboardingRecords,
  updateOffboardingRecord,
  deactivateEmployeeInOdoo,
  markEmployeeAsOffboarded,
} from '../../../services/employeeService';
import HrHeroShell from '../HrHeroShell';

export default function HrOnboardingTab({
  onOpenOnboardModal,
  onOpenOffboardModal,
  onPreviewEmail,
  onRefreshEmployees,
  headerTitle = 'Onboarding & Offboarding',
  onSync,
  isLoading = false,
}) {
  const [onboardings, setOnboardings] = useState(() => getOnboardingRecords());
  const [offboardings, setOffboardings] = useState(() => getOffboardingRecords());
  const [activePipeline, setActivePipeline] = useState('ALL'); // 'ALL' | 'onboarding' | 'offboarding'

  // Selected offboarding for managing clearances inline
  const [inspectOffboarding, setInspectOffboarding] = useState(null);

  const refreshData = () => {
    setOnboardings(getOnboardingRecords());
    setOffboardings(getOffboardingRecords());
  };

  // Telemetry Metrics
  const metrics = useMemo(() => {
    const totalOnb = onboardings.length;
    const awaitingProfile = onboardings.filter(
      (o) => o.status === 'email_sent' || o.status === 'in_progress'
    ).length;
    const activeOffb = offboardings.filter((o) => o.status !== 'completed').length;
    const completedOffb = offboardings.filter((o) => o.status === 'completed').length;
    return { totalOnb, awaitingProfile, activeOffb, completedOffb };
  }, [onboardings, offboardings]);

  // Handle Mark Onboarding Complete & Verified
  const handleCompleteOnboarding = (id) => {
    const updated = updateOnboardingRecord(id, {
      status: 'completed',
      completionPercent: 100,
    });
    refreshData();
    toast.success(`Onboarding verified and marked complete for ${updated.employeeName}!`);
  };

  // Handle Offboarding Clearance Toggle
  const handleToggleClearance = (offboardId, deptKey) => {
    const offb = offboardings.find((o) => o.id === offboardId);
    if (!offb) return;

    const rawClearances = offb.clearances && typeof offb.clearances === 'object' ? offb.clearances : {};
    const currentClearance = rawClearances[deptKey];
    const currentStatus = typeof currentClearance === 'object' && currentClearance !== null
      ? (currentClearance.status || 'pending')
      : (typeof currentClearance === 'string' ? currentClearance : 'pending');
    const nextStatus = currentStatus === 'cleared' ? 'in_progress' : 'cleared';

    const prevNotes = typeof currentClearance === 'object' && currentClearance !== null
      ? (currentClearance.notes || '')
      : '';

    const updatedClearances = {
      ...rawClearances,
      [deptKey]: {
        ...(typeof currentClearance === 'object' && currentClearance !== null ? currentClearance : {}),
        status: nextStatus,
        clearedBy: nextStatus === 'cleared' ? 'HR Operations' : '',
        notes: prevNotes,
      },
    };

    updateOffboardingRecord(offboardId, { clearances: updatedClearances });
    refreshData();
    if (inspectOffboarding?.id === offboardId) {
      setInspectOffboarding((prev) => ({ ...prev, clearances: updatedClearances }));
    }
    toast.success(`${deptKey.toUpperCase()} clearance set to ${nextStatus}`);
  };

  // Safe Inspector Open Handler
  const handleOpenInspect = (rec) => {
    if (!rec) return;
    const defaultClearances = {
      it: { status: 'pending', clearedBy: '', notes: '' },
      finance: { status: 'pending', clearedBy: '', notes: '' },
      hr: { status: 'pending', clearedBy: '', notes: '' },
      teamLead: { status: 'pending', clearedBy: '', notes: '' },
    };
    const safeClearances = rec.clearances && typeof rec.clearances === 'object'
      ? { ...defaultClearances, ...rec.clearances }
      : defaultClearances;
    const safeAssets = Array.isArray(rec.assets) ? rec.assets : [];

    setInspectOffboarding({
      ...rec,
      clearances: safeClearances,
      assets: safeAssets,
    });
  };

  // Handle Immediate Deactivation & Move to Past Employees
  const handleDeactivateEmployee = async (offboardId) => {
    const offb = offboardings.find((o) => o.id === offboardId);
    if (!offb) return;

    try {
      const exitMeta = {
        name: offb.employeeName,
        email: offb.email,
        jobTitle: offb.jobTitle,
        department: offb.department,
        leftDate: offb.lastWorkingDay,
        exitType: offb.type,
        exitReason: offb.reason,
      };
      markEmployeeAsOffboarded({ employeeId: offb.employeeId, userId: offb.employeeId, ...exitMeta });
      await deactivateEmployeeInOdoo(offb.employeeId, offb.employeeId, exitMeta);
      updateOffboardingRecord(offboardId, {
        systemAccessRevoked: true,
        status: 'completed',
      });
      refreshData();
      if (onRefreshEmployees) onRefreshEmployees();
      if (inspectOffboarding?.id === offboardId) {
        setInspectOffboarding((prev) => ({
          ...prev,
          systemAccessRevoked: true,
          status: 'completed',
        }));
      }
      toast.success(`${offb.employeeName} deactivated and moved to Past Employees.`);
    } catch {
      toast.error('Failed to deactivate employee in Odoo');
    }
  };

  // Onboardings & Offboardings list
  const filteredOnboardings = onboardings;
  const filteredOffboardings = offboardings;

  return (
    <div className="space-y-6">
      {/* 1. Header + Telemetry Metric Ribbon in ONE Orange Hero Container */}
      <HrHeroShell title={headerTitle} onSync={onSync} isLoading={isLoading}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Onboardings */}
        <div
          onClick={() => setActivePipeline('onboarding')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
            activePipeline === 'onboarding'
              ? 'bg-white border-orange-500 ring-2 ring-orange-200 shadow-sm'
              : 'bg-white border-orange-200/80 hover:border-orange-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-slate-600">
            <span>New Hires Onboarding</span>
            <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shadow-2xs">
              <UserPlus size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
            {metrics.totalOnb}
          </div>
          <span className="text-[11px] text-slate-500 font-medium mt-1">Total onboarding records</span>
        </div>

        {/* Awaiting Profile Completion */}
        <div
          onClick={() => setActivePipeline('onboarding')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
            activePipeline === 'onboarding'
              ? 'bg-white border-orange-500 ring-2 ring-orange-200 shadow-sm'
              : 'bg-white border-orange-200/80 hover:border-orange-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              Awaiting Profile
            </span>
            <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shadow-2xs">
              <Clock size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
            {metrics.awaitingProfile}
          </div>
          <span className="text-[11px] text-slate-500 font-medium mt-1">Pending profile setup</span>
        </div>

        {/* Active Offboardings */}
        <div
          onClick={() => setActivePipeline('offboarding')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
            activePipeline === 'offboarding'
              ? 'bg-white border-orange-500 ring-2 ring-orange-200 shadow-sm'
              : 'bg-white border-orange-200/80 hover:border-orange-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-slate-600">
            <span>Active Offboardings</span>
            <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shadow-2xs">
              <UserMinus size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
            {metrics.activeOffb}
          </div>
          <span className="text-[11px] text-slate-500 font-medium mt-1">Clearance in progress</span>
        </div>

        {/* Completed / Deactivated */}
        <div
          onClick={() => setActivePipeline('offboarding')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
            activePipeline === 'offboarding'
              ? 'bg-white border-orange-500 ring-2 ring-orange-200 shadow-sm'
              : 'bg-white border-orange-200/80 hover:border-orange-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-slate-600">
            <span>Offboarded</span>
            <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shadow-2xs">
              <Lock size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
            {metrics.completedOffb}
          </div>
          <span className="text-[11px] text-slate-500 font-medium mt-1">Deactivated &amp; archived</span>
        </div>
        </div>
      </HrHeroShell>

      {/* 2. Control Bar: Pipeline Filter & Quick Action Buttons */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Pipeline Toggle Pills */}
        <div className="flex items-center gap-2 overflow-x-auto">
          {[
            { id: 'ALL', label: 'All Lifecycle', count: metrics.totalOnb + metrics.activeOffb + metrics.completedOffb },
            { id: 'onboarding', label: 'Onboarding Pipeline', count: metrics.totalOnb },
            { id: 'offboarding', label: 'Offboarding Pipeline', count: metrics.activeOffb + metrics.completedOffb },
          ].map((pill) => {
            const isActive = activePipeline === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setActivePipeline(pill.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-slate-900 text-white font-bold shadow-xs'
                    : 'bg-white/85 hover:bg-white text-slate-800 font-semibold border border-slate-200/80'
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                    isActive ? 'bg-white/20 text-white font-black' : 'bg-slate-200/90 text-slate-900 font-bold'
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenOnboardModal}
            className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <UserPlus size={14} />
            <span>+ Onboard Employee</span>
          </button>

          <button
            type="button"
            onClick={onOpenOffboardModal}
            className="px-4 py-2 rounded-xl bg-[#F1F5F9] hover:bg-[#CBD5E1] text-slate-950 border border-[#CBD5E1] text-xs font-black shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <UserMinus size={14} />
            <span>+ Offboard Employee</span>
          </button>
        </div>
      </div>

      {/* 3. Section 1: Onboarding Pipeline Table */}
      {(activePipeline === 'ALL' || activePipeline === 'onboarding') && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center font-bold">
                <UserPlus size={16} />
              </div>
              <h3 className="text-sm font-black text-slate-900">
                Onboarding ({filteredOnboardings.length})
              </h3>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">New Employee</th>
                  <th className="py-3 px-4">Job Title &amp; Dept</th>
                  <th className="py-3 px-4">Joining Date</th>
                  <th className="py-3 px-4">Email Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOnboardings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      No onboarding records found. Click "+ Onboard Employee" to start.
                    </td>
                  </tr>
                ) : (
                  filteredOnboardings.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 max-w-[180px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-black flex items-center justify-center shrink-0">
                            {rec.employeeName.slice(0, 2).toUpperCase()}
                          </div>
                          <span className="text-xs font-bold text-slate-900 truncate whitespace-nowrap">{rec.employeeName}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-[200px]">
                        <div className="text-xs font-semibold text-slate-900 truncate whitespace-nowrap">{rec.jobTitle}</div>
                        <div className="text-[11px] text-slate-500 truncate whitespace-nowrap">{rec.department}</div>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-600 text-xs whitespace-nowrap">
                        {rec.joiningDate}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onPreviewEmail && onPreviewEmail(rec)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold border border-slate-200 transition-colors cursor-pointer"
                        >
                          <Mail size={12} />
                          <span>View Email</span>
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {rec.status !== 'completed' ? (
                          <button
                            type="button"
                            onClick={() => handleCompleteOnboarding(rec.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 size={12} />
                            Verify &amp; Complete
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200 whitespace-nowrap">
                            <CheckCircle2 size={12} />
                            Active Staff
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
      )}

      {/* 4. Section 2: Offboarding Pipeline Table */}
      {(activePipeline === 'ALL' || activePipeline === 'offboarding') && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#F3F4F6] text-slate-900 flex items-center justify-center font-bold">
                <UserMinus size={16} />
              </div>
              <h3 className="text-sm font-black text-slate-900">
                Offboarding ({filteredOffboardings.length})
              </h3>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Last Working Day</th>
                  <th className="py-3 px-4">Department Clearances</th>
                  <th className="py-3 px-4">System Access</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOffboardings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No offboarding records. Click "+ Offboard Employee" to record a resignation or termination.
                    </td>
                  </tr>
                ) : (
                  filteredOffboardings.map((rec) => {
                    const clearedCount = Object.values(rec.clearances || {}).filter(
                      (c) => typeof c === 'object' && c !== null ? c.status === 'cleared' : c === 'cleared'
                    ).length;
                    const totalClearances = Object.keys(rec.clearances || {}).length || 4;

                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-800 text-[11px] font-black flex items-center justify-center shrink-0">
                              {rec.employeeName.slice(0, 2).toUpperCase()}
                            </div>
                            <span className="text-xs font-bold text-slate-900 truncate whitespace-nowrap">{rec.employeeName}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {rec.type === 'termination' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-slate-100 text-slate-800 border border-slate-300">
                              <ShieldAlert size={12} /> Terminated / Fired
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-orange-50 text-orange-800 border border-orange-300">
                              Resignation
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 font-mono text-slate-700 text-xs">
                          {rec.lastWorkingDay}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-slate-800 text-xs font-semibold">
                            <span>Clearances:</span>
                            <span
                              className={`font-mono px-1.5 py-0.2 rounded-md font-bold ${
                                clearedCount === totalClearances
                                  ? 'bg-orange-100 text-orange-800'
                                  : 'bg-orange-100 text-orange-800'
                              }`}
                            >
                              {clearedCount}/{totalClearances}
                            </span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          {rec.systemAccessRevoked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-slate-100 text-slate-700 border border-slate-300">
                              <Lock size={12} /> Access Revoked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-orange-50 text-orange-800 border border-orange-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                              Active in Odoo
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <button
                              type="button"
                              title="Inspect and manage clearances & assets checklist"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleOpenInspect(rec);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <Eye size={13} />
                              <span>Clearances</span>
                            </button>

                            {!rec.systemAccessRevoked && (
                              <button
                                type="button"
                                title="Revoke system access and deactivate account in Odoo"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleDeactivateEmployee(rec.id);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] hover:bg-[#CBD5E1] text-slate-950 border border-[#CBD5E1] text-xs font-bold transition-colors cursor-pointer"
                              >
                                Revoke Access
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
      )}

      {/* 5. Clearances & Asset Inspector Drawer / Modal */}
      {inspectOffboarding && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full my-6 flex flex-col max-h-[92vh] overflow-hidden text-slate-900 font-sans">
            <div className="bg-[#F8FAFC] p-5 sm:p-6 flex items-center justify-between border-b border-orange-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white shadow-2xs flex items-center justify-center text-slate-900 font-black">
                  <UserMinus size={20} />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    Offboarding Clearances: {inspectOffboarding.employeeName}
                  </h3>
                  <p className="text-xs text-slate-700 font-medium">
                    Type: <strong className="capitalize">{inspectOffboarding.type}</strong> • Last Working Day:{' '}
                    <strong>{inspectOffboarding.lastWorkingDay}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectOffboarding(null)}
                className="w-8 h-8 rounded-xl bg-black/5 hover:bg-black/10 text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {/* Department Clearances */}
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-2">
                  1. Department Sign-Offs &amp; Clearances
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Object.entries(inspectOffboarding.clearances || {}).map(([key, rawVal]) => {
                    const isCleared = typeof rawVal === 'object' && rawVal !== null
                      ? rawVal.status === 'cleared'
                      : rawVal === 'cleared';
                    const noteText = typeof rawVal === 'object' && rawVal !== null && rawVal.notes
                      ? rawVal.notes
                      : (isCleared ? 'Cleared' : 'Pending sign-off');

                    return (
                      <div
                        key={key}
                        onClick={() => handleToggleClearance(inspectOffboarding.id, key)}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                          isCleared
                            ? 'bg-orange-50 text-orange-700 border-orange-300'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-black uppercase tracking-wider text-slate-900">
                            {key === 'teamLead' ? 'Team Lead / Handover' : `${key} Department`}
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            {noteText}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                            isCleared ? 'bg-orange-600 text-white' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {isCleared ? 'CLEARED' : 'PENDING'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* IT Handover & Recovery Notice */}
              <div className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200 text-xs text-slate-700">
                <strong className="block font-black text-slate-900 mb-0.5">
                  2. IT Hardware &amp; Gadget Recovery
                </strong>
                IT Department is notified automatically upon offboarding to collect laptops, monitors, ID cards, and company devices.
              </div>

              {/* Exit Reason Notes */}
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-1">
                  3. Recorded Exit Reason / Severance Terms
                </h4>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                  {inspectOffboarding.reason || 'No specific notes recorded.'}
                </div>
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
              {!inspectOffboarding.systemAccessRevoked && (
                <button
                  type="button"
                  onClick={() => handleDeactivateEmployee(inspectOffboarding.id)}
                  className="px-4 py-2.5 rounded-xl bg-slate-600 hover:bg-slate-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Lock size={14} />
                  <span>Revoke System Access Now</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setInspectOffboarding(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer ml-auto"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
