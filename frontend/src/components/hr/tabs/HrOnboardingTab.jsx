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
  AlertTriangle,
  RotateCcw,
  Search,
  Filter,
  Eye,
  Laptop,
  Building,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getOnboardingRecords,
  saveOnboardingRecords,
  updateOnboardingRecord,
  getOffboardingRecords,
  saveOffboardingRecords,
  updateOffboardingRecord,
  deactivateEmployeeInOdoo,
} from '../../../services/employeeService';

export default function HrOnboardingTab({
  employees = [],
  departments = [],
  onOpenOnboardModal,
  onOpenOffboardModal,
  onPreviewEmail,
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
    const activeOffb = offboardings.filter((o) => o.status === 'in_clearance').length;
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

  // Handle Asset Toggle
  const handleToggleAsset = (offboardId, assetId) => {
    const offb = offboardings.find((o) => o.id === offboardId);
    if (!offb || !Array.isArray(offb.assets)) return;

    const updatedAssets = offb.assets.map((a) =>
      a.id === assetId ? { ...a, returned: !a.returned } : a
    );

    updateOffboardingRecord(offboardId, { assets: updatedAssets });
    refreshData();
    if (inspectOffboarding?.id === offboardId) {
      setInspectOffboarding((prev) => ({ ...prev, assets: updatedAssets }));
    }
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

  // Handle Immediate Deactivation in Odoo
  const handleDeactivateEmployee = async (offboardId) => {
    const offb = offboardings.find((o) => o.id === offboardId);
    if (!offb) return;

    try {
      await deactivateEmployeeInOdoo(offb.employeeId, offb.employeeId);
      updateOffboardingRecord(offboardId, {
        systemAccessRevoked: true,
        status: 'completed',
      });
      refreshData();
      if (inspectOffboarding?.id === offboardId) {
        setInspectOffboarding((prev) => ({
          ...prev,
          systemAccessRevoked: true,
          status: 'completed',
        }));
      }
      toast.success(`Employee ${offb.employeeName} deactivated in Odoo. Access revoked.`);
    } catch (e) {
      toast.error('Failed to deactivate employee in Odoo');
    }
  };

  // Onboardings & Offboardings list
  const filteredOnboardings = onboardings;
  const filteredOffboardings = offboardings;

  return (
    <div className="space-y-6">
      {/* 1. Telemetry Metric Ribbon (4 Distinct, Meaningful Pastel Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Onboardings */}
        <div
          onClick={() => setActivePipeline('onboarding')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
            activePipeline === 'onboarding'
              ? 'bg-[#D6EAF8] border-[#85C1E9] ring-2 ring-[#3498DB] shadow-sm'
              : 'bg-[#D6EAF8] border-[#AED6F1] hover:border-[#85C1E9] shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-sky-900">
            <span>New Hires Onboarding</span>
            <div className="w-7 h-7 rounded-lg bg-white/80 flex items-center justify-center text-sky-800 shadow-2xs">
              <UserPlus size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-sky-950 mt-2">
            {metrics.totalOnb}
          </div>
          <div className="text-[11px] text-sky-800 font-medium mt-1">Total in onboarding pipeline</div>
        </div>

        {/* Awaiting Profile Completion */}
        <div
          onClick={() => setActivePipeline('onboarding')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
            activePipeline === 'onboarding'
              ? 'bg-[#E8DAEF] border-[#BB8FCE] ring-2 ring-[#9B59B6] shadow-sm'
              : 'bg-[#E8DAEF] border-[#D2B4DE] hover:border-[#BB8FCE] shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-purple-900">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
              Awaiting Profile Form
            </span>
            <div className="w-7 h-7 rounded-lg bg-white/80 flex items-center justify-center text-purple-800 shadow-2xs">
              <Clock size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-purple-950 mt-2">
            {metrics.awaitingProfile}
          </div>
          <div className="text-[11px] text-purple-800 font-medium mt-1">Employee editing profile</div>
        </div>

        {/* Active Offboardings */}
        <div
          onClick={() => setActivePipeline('offboarding')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
            activePipeline === 'offboarding'
              ? 'bg-[#FCF3CF] border-[#F7DC6F] ring-2 ring-[#F1C40F] shadow-sm'
              : 'bg-[#FCF3CF] border-[#F9E79F] hover:border-[#F7DC6F] shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-amber-900">
            <span>In-Progress Offboardings</span>
            <div className="w-7 h-7 rounded-lg bg-white/80 flex items-center justify-center text-amber-800 shadow-2xs">
              <UserMinus size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-950 mt-2">
            {metrics.activeOffb}
          </div>
          <div className="text-[11px] text-amber-800 font-medium mt-1">Resignations &amp; clearances</div>
        </div>

        {/* Completed / Deactivated */}
        <div
          onClick={() => setActivePipeline('offboarding')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
            activePipeline === 'offboarding'
              ? 'bg-[#FADBD8] border-[#F1948A] ring-2 ring-[#E74C3C] shadow-sm'
              : 'bg-[#FADBD8] border-[#F5B7B1] hover:border-[#F1948A] shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-black text-rose-900">
            <span>Offboarded / Fired</span>
            <div className="w-7 h-7 rounded-lg bg-white/80 flex items-center justify-center text-rose-800 shadow-2xs">
              <Lock size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-rose-950 mt-2">
            {metrics.completedOffb}
          </div>
          <div className="text-[11px] text-rose-800 font-medium mt-1">Access revoked in Odoo</div>
        </div>
      </div>

      {/* 2. Control Bar: Pipeline Filter & Quick Action Buttons */}
      <div className="bg-[#DDEBF7] rounded-2xl border border-[#BDD7EE] p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
            className="px-4 py-2 rounded-xl bg-[#D5F5E3] hover:bg-[#A9DFBF] text-emerald-950 border border-[#A9DFBF] text-xs font-black shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <UserPlus size={14} />
            <span>+ Onboard Employee</span>
          </button>

          <button
            type="button"
            onClick={onOpenOffboardModal}
            className="px-4 py-2 rounded-xl bg-[#FADBD8] hover:bg-[#F5B7B1] text-rose-950 border border-[#F5B7B1] text-xs font-black shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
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
              <div className="w-8 h-8 rounded-xl bg-[#DDEBF7] text-slate-900 flex items-center justify-center font-bold">
                <UserPlus size={16} />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  New Hire Onboarding Pipeline ({filteredOnboardings.length})
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  HR created basic profile &amp; dispatched invitation email; employee fills personal &amp; document details
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">New Employee</th>
                  <th className="py-3 px-4">Job Title &amp; Dept</th>
                  <th className="py-3 px-4">Joining Date</th>
                  <th className="py-3 px-4">Onboarding Stage</th>
                  <th className="py-3 px-4">Profile Completion</th>
                  <th className="py-3 px-4">Assigned Hardware</th>
                  <th className="py-3 px-4">Email Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOnboardings.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      No onboarding records found. Click "+ Onboard Employee" to start.
                    </td>
                  </tr>
                ) : (
                  filteredOnboardings.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-[#DDEBF7] text-slate-800 text-[11px] font-black flex items-center justify-center shrink-0">
                            {rec.employeeName.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900">{rec.employeeName}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{rec.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-700">
                        <div className="font-semibold text-xs text-slate-900">{rec.jobTitle}</div>
                        <div className="text-[11px] text-slate-500">{rec.department}</div>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-600 text-xs">
                        {rec.joiningDate}
                      </td>

                      <td className="py-3.5 px-4">
                        {rec.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-800 border border-emerald-300">
                            <CheckCircle2 size={12} /> Profile Completed &amp; Verified
                          </span>
                        ) : rec.status === 'in_progress' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-sky-50 text-sky-800 border border-sky-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                            Employee Filling Profile
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-50 text-amber-800 border border-amber-300">
                            <Mail size={12} /> Email Dispatched
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 min-w-[140px]">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 mb-1">
                          <span>Progress</span>
                          <span>{rec.completionPercent}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                          <div
                            className={`h-full transition-all duration-300 ${
                              rec.completionPercent === 100
                                ? 'bg-emerald-500'
                                : rec.completionPercent >= 50
                                ? 'bg-sky-500'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${rec.completionPercent}%` }}
                          />
                        </div>
                      </td>

                      {/* Assigned Hardware */}
                      <td className="py-3.5 px-4">
                        {rec.hardwareAssets && rec.hardwareAssets.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-[210px]">
                            {rec.hardwareAssets.map((hw) => (
                              <span
                                key={hw.id || hw.name}
                                title={`${hw.name} (${hw.category})`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[10px] font-bold border border-slate-200"
                              >
                                <Laptop size={10} className="text-slate-500 shrink-0" />
                                <span className="truncate max-w-[130px]">{hw.name}</span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">Standard Setup</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => onPreviewEmail && onPreviewEmail(rec)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Mail size={12} />
                          <span>View Sent Email</span>
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {rec.status !== 'completed' ? (
                            <button
                              type="button"
                              onClick={() => handleCompleteOnboarding(rec.id)}
                              className="px-3 py-1 rounded-lg bg-[#D5F5E3] hover:bg-[#D5F5E3]/80 text-emerald-900 border border-emerald-300 text-xs font-bold transition-colors cursor-pointer"
                            >
                              Verify &amp; Complete
                            </button>
                          ) : (
                            <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 size={13} /> Active Staff
                            </span>
                          )}
                        </div>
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
              <div className="w-8 h-8 rounded-xl bg-[#FCE1E4] text-rose-900 flex items-center justify-center font-bold">
                <UserMinus size={16} />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Offboarding Pipeline (Resignations &amp; Terminations) ({filteredOffboardings.length})
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Manage exit notice, asset recovery, IT/Finance clearances, and system access deactivation
                </p>
              </div>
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
                  <th className="py-3 px-4">Assets Return</th>
                  <th className="py-3 px-4">System Access</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOffboardings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No offboarding records. Click "+ Offboard Employee" to record a resignation or termination.
                    </td>
                  </tr>
                ) : (
                  filteredOffboardings.map((rec) => {
                    const clearedCount = Object.values(rec.clearances || {}).filter(
                      (c) => typeof c === 'object' && c !== null ? c.status === 'cleared' : c === 'cleared'
                    ).length;
                    const totalClearances = Object.keys(rec.clearances || {}).length || 4;
                    const returnedAssetsCount = (rec.assets || []).filter((a) => a.returned).length;
                    const totalAssets = (rec.assets || []).length;

                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-rose-50 text-rose-800 text-[11px] font-black flex items-center justify-center shrink-0">
                              {rec.employeeName.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="text-xs font-bold text-slate-900">{rec.employeeName}</div>
                              <div className="text-[11px] text-slate-500 font-mono">{rec.email}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {rec.type === 'termination' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-50 text-rose-800 border border-rose-300">
                              <ShieldAlert size={12} /> Terminated / Fired
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-50 text-amber-800 border border-amber-300">
                              Resignation
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 font-mono text-slate-700 text-xs">
                          {rec.lastWorkingDay}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EBF5FB] border border-[#D4E6F1] text-slate-800 text-xs font-semibold">
                            <span>Clearances:</span>
                            <span
                              className={`font-mono px-1.5 py-0.2 rounded-md font-bold ${
                                clearedCount === totalClearances
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {clearedCount}/{totalClearances}
                            </span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EBF5FB] border border-[#D4E6F1] text-slate-800 text-xs font-semibold">
                            <span>Assets:</span>
                            <span
                              className={`font-mono px-1.5 py-0.2 rounded-md font-bold ${
                                returnedAssetsCount === totalAssets
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {returnedAssetsCount}/{totalAssets}
                            </span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          {rec.systemAccessRevoked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-slate-100 text-slate-700 border border-slate-300">
                              <Lock size={12} /> Access Revoked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-800 border border-emerald-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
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
                              className="px-2.5 py-1 rounded-lg bg-[#DDEBF7] hover:bg-[#D4E6F1] text-slate-900 border border-[#D4E6F1] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <Eye size={13} />
                              <span>Clearances &amp; Assets</span>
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
                                className="px-2.5 py-1 rounded-lg bg-[#FADBD8] hover:bg-[#F5B7B1] text-rose-950 border border-[#F5B7B1] text-xs font-bold transition-colors cursor-pointer"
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
            <div className="bg-[#DDEBF7] p-5 sm:p-6 flex items-center justify-between border-b border-[#D6EAF8]">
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
                            ? 'bg-[#D5F5E3] border-emerald-300'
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
                            isCleared ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {isCleared ? 'CLEARED' : 'PENDING'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Asset Recovery Checklist */}
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-2">
                  2. Physical Assets Recovery Checklist (Click to toggle)
                </h4>
                <div className="space-y-2">
                  {(inspectOffboarding.assets || []).map((asset) => (
                    <div
                      key={asset.id}
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleAsset(inspectOffboarding.id, asset.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleToggleAsset(inspectOffboarding.id, asset.id);
                        }
                      }}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={Boolean(asset.returned)}
                          onChange={() => {}}
                          onClick={(e) => e.stopPropagation()}
                          className="w-4 h-4 rounded-md border-slate-300 text-emerald-600 focus:ring-0 cursor-pointer"
                        />
                        <span
                          className={`text-xs ${
                            asset.returned
                              ? 'text-slate-400 line-through font-medium'
                              : 'text-slate-900 font-bold'
                          }`}
                        >
                          {asset.name}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          asset.returned
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {asset.returned ? 'Returned' : 'Pending Return'}
                      </span>
                    </div>
                  ))}
                </div>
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
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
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
