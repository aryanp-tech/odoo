// src/pages/employee/TeamReviewsPage.jsx
// Dedicated workspace for Project Managers and Team Leaders to review assigned employees' PMS forms and approve Leave & WFH requests (before HR).

import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { getStoredSession } from '../../services/authService';
import { callOdooKw } from '../../services/api/apiSlice';
import {
  getAllEmployees,
  getAssignedEmployeesForManager,
  doesLeaveRequirePmApproval,
  getPmApprovedLeaveIds,
  markLeavePmApproved,
} from '../../services/employeeService';
import QuarterlyReviewStudio from '../../components/pms/QuarterlyReviewStudio';
import toast from 'react-hot-toast';
import {
  Award,
  CalendarCheck,
  Users,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Clock,
  FileCheck2,
} from 'lucide-react';

export default function TeamReviewsPage() {
  const user = getStoredSession() || {};
  const userEmpId = user.employee_id || user.id;

  const [activeTab, setActiveTab] = useState('pms'); // 'pms' | 'leaves'
  const [isLoading, setIsLoading] = useState(true);
  const [teamPendingReviews, setTeamPendingReviews] = useState([]);
  const [teamLeaves, setTeamLeaves] = useState([]);
  const [liveEmployees, setLiveEmployees] = useState([]);
  const [selectedReviewId, setSelectedReviewId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const selfLiveEmp =
    liveEmployees.find((e) => Number(e.id) === Number(userEmpId)) ||
    (user?.email && liveEmployees.find((e) => (e.work_email || '').toLowerCase() === user.email.toLowerCase())) ||
    (user?.name && liveEmployees.find((e) => (e.name || '').toLowerCase() === user.name.toLowerCase()));
  const effectiveEmpId = selfLiveEmp?.id || userEmpId;

  const assignedStaff = (() => {
    const localAssigned = getAssignedEmployeesForManager(effectiveEmpId, user?.name);
    if (liveEmployees.length === 0) return localAssigned;
    const seen = new Set(localAssigned.map((e) => String(e.employee_id || e.id)));
    const combined = [...localAssigned];
    liveEmployees.forEach((emp) => {
      const pid = Array.isArray(emp.parent_id) ? emp.parent_id[0] : emp.parent_id;
      const pname = Array.isArray(emp.parent_id) ? emp.parent_id[1] : '';
      const isMine =
        (pid && Number(pid) === Number(effectiveEmpId)) ||
        (pname && user?.name && pname.toLowerCase() === user.name.toLowerCase());
      if (isMine && !seen.has(String(emp.id))) {
        seen.add(String(emp.id));
        combined.push({
          id: emp.id,
          employee_id: emp.id,
          name: emp.name,
          job_title: emp.job_title || 'Employee',
          department: Array.isArray(emp.department_id) ? emp.department_id[1] : 'Team',
          avatar_initials: (emp.name || 'EM').slice(0, 2).toUpperCase(),
        });
      }
    });
    return combined;
  })();

  const loadTeamWorkspace = useCallback(async () => {
    setIsLoading(true);
    try {
      const pmsFields = [
        'id',
        'name',
        'designation',
        'department',
        'quarter_name',
        'quarter_start_date',
        'quarter_end_date',
        'state',
        'manager_id',
      ];
      const leaveFields = [
        'id',
        'employee_id',
        'holiday_status_id',
        'number_of_days',
        'request_date_from',
        'request_date_to',
        'state',
        'name',
      ];

      const [pmsRes, leaveRes, empRes] = await Promise.all([
        callOdooKw(
          'quarterly.review',
          'search_read',
          [[['state', '=', 'submit'], ['name', '!=', userEmpId]]],
          { fields: pmsFields, order: 'id desc' }
        ).catch(() => []),
        callOdooKw(
          'hr.leave',
          'search_read',
          [[['state', 'in', ['confirm', 'validate1', 'validate', 'refuse']]]],
          { fields: leaveFields, order: 'id desc', limit: 100 }
        ).catch(() => []),
        callOdooKw(
          'hr.employee',
          'search_read',
          [[]],
          { fields: ['id', 'name', 'work_email', 'parent_id', 'job_title', 'department_id'] }
        ).catch(() => []),
      ]);

      const liveEmps = Array.isArray(empRes) ? empRes : [];
      setLiveEmployees(liveEmps);
      const selfLiveEmp =
        liveEmps.find((e) => Number(e.id) === Number(userEmpId)) ||
        (user?.email && liveEmps.find((e) => (e.work_email || '').toLowerCase() === user.email.toLowerCase())) ||
        (user?.name && liveEmps.find((e) => (e.name || '').toLowerCase() === user.name.toLowerCase()));
      const effectiveEmpId = selfLiveEmp?.id || userEmpId;

      const allEmployees = getAllEmployees();
      const isExecutiveOversight = ['cto', 'super_admin'].includes(user?.role);

      const matchesManager = (empId, empName, recordMgrIds = []) => {
        if (Number(empId) === Number(effectiveEmpId)) return false;
        const liveEmp =
          (empId && liveEmps.find((e) => Number(e.id) === Number(empId))) ||
          (empName && liveEmps.find((e) => e.name?.toLowerCase() === empName.toLowerCase()));
        const localEmp = allEmployees.find(
          (e) =>
            (empId && (String(e.employee_id) === String(empId) || String(e.id) === String(empId))) ||
            (empName && e.name?.toLowerCase() === empName.toLowerCase())
        );
        if (['team_lead', 'project_manager'].includes(localEmp?.role)) return false;
        if (isExecutiveOversight) return true;

        const odooParentId = Array.isArray(liveEmp?.parent_id) ? liveEmp.parent_id[0] : null;
        const odooParentName = Array.isArray(liveEmp?.parent_id) ? liveEmp.parent_id[1] : '';
        const matchesOdooParent =
          (odooParentId && Number(odooParentId) === Number(effectiveEmpId)) ||
          (odooParentName && user?.name && odooParentName.toLowerCase() === user.name.toLowerCase());
        const matchesOdooMgr =
          Array.isArray(recordMgrIds) &&
          recordMgrIds.some((m) =>
            Array.isArray(m) ? Number(m[0]) === Number(effectiveEmpId) : Number(m) === Number(effectiveEmpId)
          );
        const matchesLocalMgrId =
          localEmp?.managerId && Number(localEmp.managerId) === Number(effectiveEmpId);
        const matchesLocalMgrName =
          localEmp?.manager &&
          user?.name &&
          localEmp.manager.toLowerCase() === user.name.toLowerCase();

        return matchesOdooParent || matchesOdooMgr || matchesLocalMgrId || matchesLocalMgrName;
      };

      const scopedReviews = (Array.isArray(pmsRes) ? pmsRes : []).filter((r) => {
        const revEmpId = Array.isArray(r.name) ? r.name[0] : r.name;
        const revEmpName = Array.isArray(r.name) ? r.name[1] : '';
        return matchesManager(revEmpId, revEmpName, r.manager_id);
      });

      const scopedLeaves = (Array.isArray(leaveRes) ? leaveRes : []).filter((l) => {
        const empId = Array.isArray(l.employee_id) ? l.employee_id[0] : l.employee_id;
        const empName = Array.isArray(l.employee_id) ? l.employee_id[1] : '';
        if (Number(empId) === Number(userEmpId)) return false;
        // Sick Leave goes directly to HR (not PM/TL)
        const typeName = Array.isArray(l.holiday_status_id) ? l.holiday_status_id[1] : '';
        if (typeName.toLowerCase().includes('sick')) return false;
        return matchesManager(empId, empName);
      });

      setTeamPendingReviews(scopedReviews);
      setTeamLeaves(scopedLeaves);
    } catch (err) {
      console.warn('Failed to load team reviews/leaves:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userEmpId, user?.name, user?.role]);

  useEffect(() => {
    loadTeamWorkspace();
  }, [loadTeamWorkspace]);

  const pmApprovedIds = getPmApprovedLeaveIds();
  const pendingLeaves = teamLeaves.filter(
    (l) =>
      l.state === 'confirm' &&
      !pmApprovedIds.includes(String(l.id)) &&
      (doesLeaveRequirePmApproval(l, liveEmployees) || ['cto', 'super_admin'].includes(user?.role))
  );
  const processedLeaves = teamLeaves.filter(
    (l) => l.state !== 'confirm' || pmApprovedIds.includes(String(l.id))
  );

  const handlePmApproveLeave = async (leave) => {
    try {
      markLeavePmApproved(leave.id);
      try {
        await callOdooKw('hr.leave', 'write', [[leave.id], { state: 'validate1' }]);
      } catch {
        try {
          await callOdooKw('hr.leave', 'action_approve', [[leave.id]]);
        } catch {
          // Local PM approval marker still forwards to HR queue
        }
      }
      toast.success('Approved by Manager/TL and forwarded to HR for final approval!');
      loadTeamWorkspace();
    } catch (err) {
      console.error('Failed PM leave approval:', err);
      toast.error('Failed to approve request');
    }
  };

  const handlePmRejectLeave = async (leave) => {
    try {
      try {
        await callOdooKw('hr.leave', 'action_refuse', [[leave.id]]);
      } catch {
        await callOdooKw('hr.leave', 'write', [[leave.id], { state: 'refuse' }]);
      }
      toast('Request refused by Manager/Team Lead.', { icon: '🚫' });
      loadTeamWorkspace();
    } catch (err) {
      console.error('Failed PM leave refusal:', err);
      toast.error('Failed to refuse request');
    }
  };

  const quarterLabel = (q) => {
    if (q === '1') return '1st Quarter';
    if (q === '2') return '2nd Quarter';
    if (q === '3') return '3rd Quarter';
    if (q === '4') return '4th Quarter';
    return 'Quarterly Review';
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex text-slate-800 font-sans antialiased">
      <Sidebar activeTab="team-reviews" />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <TopNavbar user={user} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto space-y-6 overflow-y-auto">
          {/* Hero Header */}
          <div className="bg-[#FDF1E6] rounded-3xl p-6 sm:p-7 text-[#0F172A] border border-[#F5D5B8] shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white border border-orange-200 text-[#F28C28] flex items-center justify-center shrink-0">
                  <FileCheck2 size={24} />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                    Team PMS &amp; Leave Approvals
                  </h1>
                  <p className="text-xs font-medium text-slate-600 mt-0.5">
                    Review your assigned employees&apos; PMS forms and approve Leave / WFH requests before they route to HR.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={loadTeamWorkspace}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-slate-900 border border-[#E2E8F0] hover:bg-slate-50 shadow-2xs cursor-pointer"
              >
                <RefreshCw size={13} className={isLoading ? 'animate-spin text-[#F28C28]' : 'text-[#F28C28]'} />
                <span>Refresh</span>
              </button>
            </div>

            {/* Sub-Tab Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('pms')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'pms'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-800 border border-[#E2E8F0] hover:bg-slate-50'
                }`}
              >
                <Award size={14} className={activeTab === 'pms' ? 'text-[#F28C28]' : 'text-[#F28C28]'} />
                <span>Team PMS Reviews ({teamPendingReviews.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('leaves')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'leaves'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-800 border border-[#E2E8F0] hover:bg-slate-50'
                }`}
              >
                <CalendarCheck size={14} className="text-[#F28C28]" />
                <span>Leave &amp; WFH Approvals ({pendingLeaves.length})</span>
              </button>
            </div>
          </div>

          {isFormOpen && selectedReviewId ? (
            <QuarterlyReviewStudio
              isOpen={isFormOpen}
              reviewId={selectedReviewId}
              currentUser={user}
              onClose={() => {
                setIsFormOpen(false);
                setSelectedReviewId(null);
              }}
              onSuccess={() => {
                loadTeamWorkspace();
              }}
            />
          ) : activeTab === 'pms' ? (
            <div className="space-y-6">
              {/* Pending PMS Reviews */}
              <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Clock size={16} className="text-[#F28C28]" />
                    <span>Pending PMS Reviews ({teamPendingReviews.length})</span>
                  </h2>
                  <span className="text-[11px] font-medium text-slate-500">
                    Submit to forward directly to HR
                  </span>
                </div>

                {teamPendingReviews.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                    No team PMS forms are pending your review right now.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {teamPendingReviews.map((rev) => {
                      const empName = Array.isArray(rev.name) ? rev.name[1] : 'Employee';
                      const deptName = Array.isArray(rev.department) ? rev.department[1] : rev.department || 'Team';
                      return (
                        <div
                          key={rev.id}
                          className="p-4 rounded-2xl border border-[#F5D5B8] bg-[#FDF1E6]/40 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black text-slate-900 truncate">{empName}</div>
                            <div className="text-[11px] text-slate-600 truncate mt-0.5">
                              {quarterLabel(rev.quarter_name)} • {deptName}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedReviewId(rev.id);
                              setIsFormOpen(true);
                            }}
                            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
                          >
                            Review &amp; Submit
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Assigned Employees */}
              <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Users size={16} className="text-[#F28C28]" />
                    <span>My Assigned Employees ({assignedStaff.length})</span>
                  </h2>
                </div>

                {assignedStaff.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                    No employees are currently assigned to you.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {assignedStaff.map((member) => (
                      <div
                        key={member.employee_id || member.id}
                        className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center gap-3"
                      >
                        <div className="w-9 h-9 rounded-xl bg-white border border-orange-200 text-orange-600 font-black text-xs flex items-center justify-center shrink-0">
                          {member.avatar_initials || 'EM'}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{member.name}</div>
                          <div className="text-[11px] text-slate-600 truncate">
                            {member.job_title || member.roleLabel} • {member.department}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Pending Leave & WFH Requests */}
              <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <CalendarCheck size={16} className="text-[#F28C28]" />
                    <span>Pending Leave &amp; WFH Approvals ({pendingLeaves.length})</span>
                  </h2>
                  <span className="text-[11px] font-medium text-slate-500">
                    Sick Leave goes directly to HR • Approved requests route to HR
                  </span>
                </div>

                {pendingLeaves.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                    No Leave or WFH requests from your team are pending approval.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingLeaves.map((leave) => {
                      const empName = Array.isArray(leave.employee_id) ? leave.employee_id[1] : 'Employee';
                      const typeName = Array.isArray(leave.holiday_status_id) ? leave.holiday_status_id[1] : 'Leave / WFH';
                      return (
                        <div
                          key={leave.id}
                          className="p-5 rounded-2xl border border-[#F5D5B8] bg-[#FDF1E6]/35 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-sm font-black text-slate-900">{empName}</div>
                              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white border border-orange-200 text-orange-700">
                                {typeName}
                              </span>
                            </div>
                            <span className="text-xs font-black text-slate-900">
                              {leave.number_of_days} Day(s)
                            </span>
                          </div>

                          <div className="text-[11px] font-mono text-slate-600 bg-white px-3 py-2 rounded-xl border border-slate-200 flex items-center justify-between">
                            <span>{leave.request_date_from}</span>
                            <span>&rarr;</span>
                            <span>{leave.request_date_to}</span>
                          </div>

                          <p className="text-xs text-slate-700 italic">
                            &ldquo;{leave.name || 'Leave / WFH Request'}&rdquo;
                          </p>

                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#F5D5B8]">
                            <button
                              type="button"
                              onClick={() => handlePmApproveLeave(leave)}
                              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                            >
                              <CheckCircle2 size={14} className="text-[#F28C28]" />
                              <span>Approve &rarr; HR</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePmRejectLeave(leave)}
                              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-[#E2E8F0] text-xs font-bold cursor-pointer"
                            >
                              <XCircle size={14} className="text-[#F28C28]" />
                              <span>Refuse</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Processed / Forwarded to HR */}
              {processedLeaves.length > 0 && (
                <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-xs space-y-3">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Forwarded to HR / Completed ({processedLeaves.length})
                  </h3>
                  <div className="divide-y divide-slate-100">
                    {processedLeaves.slice(0, 12).map((leave) => {
                      const empName = Array.isArray(leave.employee_id) ? leave.employee_id[1] : 'Employee';
                      const typeName = Array.isArray(leave.holiday_status_id) ? leave.holiday_status_id[1] : 'Leave';
                      const statusLabel =
                        leave.state === 'validate'
                          ? 'Approved by HR'
                          : leave.state === 'refuse'
                          ? 'Refused'
                          : 'Forwarded to HR';
                      return (
                        <div key={leave.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900">{empName}</span>
                            <span className="text-slate-500 ml-2">
                              {typeName} ({leave.request_date_from} &rarr; {leave.request_date_to})
                            </span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                            {statusLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
