// src/pages/hr/HrAdminPage.jsx
// Dedicated HR Administration Hub for Latitude TechnoLabs
// Features: All Employees Attendance Management & Editing, Leave & WFH Approvals/Rejections,
// Office Poll Creation, and PMS (Performance Management System) Form Creation.

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { callOdooKw, fetchHrAttendances } from '../../services/api/apiSlice';
import { getStoredSession } from '../../services/authService';
import { useTicketSync } from '../../hooks/useTicketSync';
import {
  getAllEmployees,
  getOffboardingRecords,
  isCurrentEmployee,
  getStoredPmsReviews,
  mergePmsReviewsWithArchive,
} from '../../services/employeeService';
import toast from 'react-hot-toast';
import HrHeroShell from '../../components/hr/HrHeroShell';
import { createNotification } from '../../services/notificationService';

// Tab Components
import HrDashboardTab from '../../components/hr/tabs/HrDashboardTab';
import HrAttendanceTab from '../../components/hr/tabs/HrAttendanceTab';
import HrAnalyticsTab from '../../components/hr/tabs/HrAnalyticsTab';
import HrLeavesTab from '../../components/hr/tabs/HrLeavesTab';
import HrPollsTab from '../../components/hr/tabs/HrPollsTab';
import HrPmsTab from '../../components/hr/tabs/HrPmsTab';
import HrOnboardingTab from '../../components/hr/tabs/HrOnboardingTab';
import HrTicketsTab from '../../components/hr/tabs/HrTicketsTab';
import HrEmployeesRosterTab from '../../components/hr/tabs/HrEmployeesRosterTab';
import HrEmployeeProfilesTab from '../../components/hr/tabs/HrEmployeeProfilesTab';

// Modals
import EditAttendanceModal from '../../components/hr/modals/EditAttendanceModal';
import CreatePollModal from '../../components/hr/modals/CreatePollModal';
import DispatchPmsModal from '../../components/hr/modals/DispatchPmsModal';
import QuarterlyReviewStudio from '../../components/pms/QuarterlyReviewStudio';
import VoterInspectorModal from '../../components/hr/modals/VoterInspectorModal';
import HrOnboardEmployeeModal from '../../components/hr/modals/HrOnboardEmployeeModal';
import HrOffboardEmployeeModal from '../../components/hr/modals/HrOffboardEmployeeModal';
import HrOnboardingEmailPreviewModal from '../../components/hr/modals/HrOnboardingEmailPreviewModal';

export default function HrAdminPage() {
  const sessionUser = getStoredSession() || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const validTabs = ['dashboard', 'attendance', 'analytics', 'leaves', 'polls', 'pms', 'employees', 'profiles', 'tickets', 'onboarding'];
  const initialTab = validTabs.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'dashboard';

  // Active top-level HR workspace tab
  const [activeTab, setActiveTabState] = useState(initialTab);
  const setActiveTab = (tabId) => {
    setActiveTabState(tabId);
    if (tabId === 'dashboard') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: tabId });
    }
  };

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && validTabs.includes(paramTab)) {
      setActiveTabState(paramTab);
    } else if (!paramTab) {
      setActiveTabState('dashboard');
    }
  }, [searchParams]);

  const [isLoading, setIsLoading] = useState(true);

  // Data states
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [attendanceMonth, setAttendanceMonth] = useState('ALL');
  const [leaves, setLeaves] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [appraisals, setAppraisals] = useState(() => getStoredPmsReviews());
  const [projects, setProjects] = useState([]);
  const [timesheets, setTimesheets] = useState([]);

  // Selected Employee for Attendance Drill-down View
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [attendanceSearchQuery, setAttendanceSearchQuery] = useState('');
  const { tickets: hrTickets, reloadTickets: reloadHrTickets } = useTicketSync({
    department: 'HR',
    defaultRequester: sessionUser?.name || 'Employee',
  });

  // Modals
  const [editAttendanceModal, setEditAttendanceModal] = useState(null);
  const [createPollModalOpen, setCreatePollModalOpen] = useState(false);
  const [editingPollPost, setEditingPollPost] = useState(null);
  const [dispatchPmsModalOpen, setDispatchPmsModalOpen] = useState(false);
  const [selectedReviewId, setSelectedReviewId] = useState(null);
  const [voterInspectorModal, setVoterInspectorModal] = useState(null);
  const [ballotsRevision, setBallotsRevision] = useState(0);
  const [onboardModalOpen, setOnboardModalOpen] = useState(false);
  const [offboardModalOpen, setOffboardModalOpen] = useState(false);
  const [emailPreviewRecord, setEmailPreviewRecord] = useState(null);

  // Filters
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('confirm'); // 'confirm' | 'validate' | 'refuse' | 'all'
  const [pollFilter, setPollFilter] = useState('polls'); // 'polls' | 'announcements' (no 'all')

  // Load live data from Odoo 14
  const loadHrData = async () => {
    setIsLoading(true);
    const localEmps = getAllEmployees();
    const offboardings = getOffboardingRecords();
    try {
      // 1. Fetch ALL employees (including offboarded/archived via active_test: false) and merge with role & exit metadata
      const empsRes = await callOdooKw('hr.employee', 'search_read', [[]], {
        fields: ['id', 'name', 'work_email', 'job_title', 'department_id', 'work_location', 'active'],
        order: 'name asc',
        context: { active_test: false },
      });
      if (Array.isArray(empsRes) && empsRes.length > 0) {
        const mergedEmps = empsRes.map((emp) => {
          const emailLower = (emp.work_email || '').toLowerCase();
          const localMatch = localEmps.find(
            (l) => String(l.employee_id) === String(emp.id) || (emailLower && (l.email || '').toLowerCase() === emailLower)
          );
          const offbMatch = offboardings.find(
            (o) => String(o.employeeId) === String(emp.id) || (emailLower && (o.email || '').toLowerCase() === emailLower)
          );
          const isPast =
            emp.active === false ||
            localMatch?.status === 'Inactive' ||
            localMatch?.employmentStatus === 'past' ||
            Boolean(offbMatch);

          return {
            ...emp,
            role: localMatch?.role || 'employee',
            roleLabel: localMatch?.roleLabel || emp.job_title || 'Standard Employee',
            active: !isPast,
            status: isPast ? 'Inactive' : (localMatch?.status || 'Active'),
            employmentStatus: isPast ? 'past' : 'current',
            leftDate: isPast ? (offbMatch?.lastWorkingDay || localMatch?.leftDate || null) : null,
            exitType: isPast ? (offbMatch?.type || localMatch?.exitType || null) : null,
            exitReason: isPast ? (offbMatch?.reason || localMatch?.exitReason || '') : '',
          };
        });

        const seenIds = new Set(mergedEmps.map((m) => String(m.id)));
        const seenEmails = new Set(mergedEmps.map((m) => (m.work_email || '').toLowerCase()).filter(Boolean));
        localEmps.forEach((l) => {
          const em = (l.email || '').toLowerCase();
          if ((!em || !seenEmails.has(em)) && !seenIds.has(String(l.employee_id || l.id))) {
            mergedEmps.push({
              ...l,
              id: l.employee_id || l.id,
              work_email: l.email,
              department_id: l.department_id || (l.department ? [0, l.department] : null),
            });
          }
        });
        setEmployees(mergedEmps);
      } else {
        setEmployees(
          localEmps.map((l) => ({
            ...l,
            id: l.employee_id || l.id,
            work_email: l.email,
            department_id: l.department_id || (l.department ? [0, l.department] : null),
          }))
        );
      }

      // 2. Fetch departments
      const deptsRes = await callOdooKw('hr.department', 'search_read', [[]], {
        fields: ['id', 'name', 'total_employee'],
        order: 'name asc',
      });
      if (Array.isArray(deptsRes)) setDepartments(deptsRes);

      // 3. Fetch all employees' attendance (search + read, exclude auto-absent/leave placeholders)
      const attsRes = await fetchHrAttendances(
        [],
        ['id', 'employee_id', 'department_id', 'check_in', 'check_out', 'worked_hours', 'is_leave', 'is_auto_absent'],
        { order: 'check_in desc', limit: 1000 }
      );
      if (Array.isArray(attsRes)) {
        setAttendances(attsRes);
      }

      // 4. Fetch leave & WFH requests
      const leavesRes = await callOdooKw('hr.leave', 'search_read', [[]], {
        fields: [
          'id',
          'name',
          'employee_id',
          'holiday_status_id',
          'request_date_from',
          'request_date_to',
          'date_from',
          'date_to',
          'number_of_days',
          'state',
        ],
        order: 'id desc',
      });
      if (Array.isArray(leavesRes)) setLeaves(leavesRes);

      // 5. Fetch leave allocations
      const allocsRes = await callOdooKw('hr.leave.allocation', 'search_read', [[]], {
        fields: ['id', 'employee_id', 'holiday_status_id', 'number_of_days', 'state'],
        order: 'id desc',
      });
      if (Array.isArray(allocsRes)) setAllocations(allocsRes);

      // 6. Fetch announcements & office polls
      const annRes = await callOdooKw('hr.announcement', 'search_read', [[]], {
        fields: ['id', 'name', 'announcement_reason', 'announcement', 'date_start', 'date_end', 'state'],
        order: 'id desc',
      });
      if (Array.isArray(annRes)) setAnnouncements(annRes);

      // 7. Fetch appraisals (quarterly.review)
      const appRes = await callOdooKw('quarterly.review', 'search_read', [[]], {
        fields: [
          'id',
          'name',
          'designation',
          'employee_no',
          'department',
          'location',
          'quarter_name',
          'quarter_start_date',
          'quarter_end_date',
          'state',
          'create_quarter_date',
          'mail_send_date',
          'submit_date',
          'complete_date',
          'final_rating',
          'total_manager_rating',
          'manager_id',
        ],
        order: 'id desc',
      });
      if (Array.isArray(appRes)) {
        setAppraisals(mergePmsReviewsWithArchive(appRes));
      } else {
        setAppraisals(getStoredPmsReviews());
      }

      // 8. Fetch company projects (project.project)
      try {
        const projsRes = await callOdooKw('project.project', 'search_read', [[]], {
          fields: ['id', 'name', 'user_id', 'task_count', 'privacy_visibility'],
          order: 'name asc',
        });
        if (Array.isArray(projsRes)) setProjects(projsRes);
      } catch (pErr) {
        console.warn('Projects fetch warning in HR Admin:', pErr);
      }

      // 9. Fetch timesheets (account.analytic.line)
      try {
        const timesheetRes = await callOdooKw('account.analytic.line', 'search_read', [[]], {
          fields: ['id', 'name', 'user_id', 'employee_id', 'project_id', 'unit_amount', 'date'],
          order: 'date desc',
          limit: 1000,
        });
        if (Array.isArray(timesheetRes)) setTimesheets(timesheetRes);
      } catch (tsErr) {
        console.warn('Timesheet fetch warning in HR Admin:', tsErr);
      }

      // 10. Sync HR-only support tickets via shared hook
      reloadHrTickets({ silent: true });
    } catch (err) {
      console.warn('HR data live sync warning:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHrData();
  }, []);

  // -------------------------------------------------------------------------
  // Handlers: Attendance Management
  // -------------------------------------------------------------------------
  const handleSaveAttendanceEdit = async (id, check_in, check_out) => {
    try {
      await callOdooKw('hr.attendance', 'write', [
        [id],
        {
          check_in: check_in || false,
          check_out: check_out || false,
        },
      ]);
      toast.success('Attendance record updated in Odoo 14!');
      setEditAttendanceModal(null);
      loadHrData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update attendance record in Odoo');
    }
  };

  // -------------------------------------------------------------------------
  // Handlers: Leave & WFH Approvals & Rejections
  // -------------------------------------------------------------------------
  const handleApproveLeave = async (leaveId) => {
    try {
      try {
        await callOdooKw('hr.leave', 'action_validate', [[leaveId]]);
      } catch {
        try {
          await callOdooKw('hr.leave', 'action_approve', [[leaveId]]);
        } catch {
          await callOdooKw('hr.leave', 'write', [[leaveId], { state: 'validate' }]);
        }
      }
      toast.success('Leave / WFH request Approved successfully!');

      // Notify the applicant employee
      const targetLeave = leaves.find((l) => l.id === leaveId);
      const empId = Array.isArray(targetLeave?.employee_id) ? targetLeave.employee_id[0] : null;
      const empName = Array.isArray(targetLeave?.employee_id) ? targetLeave.employee_id[1] : 'Employee';
      const leaveType = Array.isArray(targetLeave?.holiday_status_id) ? targetLeave.holiday_status_id[1] : 'Leave';

      createNotification({
        title: `Leave Approved: ${leaveType} (${targetLeave?.number_of_days || 1}d)`,
        message: `Your ${leaveType} application (${targetLeave?.number_of_days || 1} day(s)) for ${empName} was approved by HR Administration.`,
        type: 'leave_status',
        targetRole: 'all',
        targetUserId: empId,
        actionUrl: '/leaves',
      });

      loadHrData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to approve leave request');
    }
  };

  const handleRejectLeave = async (leaveId) => {
    try {
      try {
        await callOdooKw('hr.leave', 'action_refuse', [[leaveId]]);
      } catch {
        await callOdooKw('hr.leave', 'write', [[leaveId], { state: 'refuse' }]);
      }
      toast('Leave / WFH request Refused/Rejected.', { icon: '🚫' });

      // Notify the applicant employee
      const targetLeave = leaves.find((l) => l.id === leaveId);
      const empId = Array.isArray(targetLeave?.employee_id) ? targetLeave.employee_id[0] : null;
      const empName = Array.isArray(targetLeave?.employee_id) ? targetLeave.employee_id[1] : 'Employee';
      const leaveType = Array.isArray(targetLeave?.holiday_status_id) ? targetLeave.holiday_status_id[1] : 'Leave';

      createNotification({
        title: `Leave Rejected: ${leaveType} (${targetLeave?.number_of_days || 1}d)`,
        message: `Your ${leaveType} request for ${empName} was not approved by HR Administration. Contact HR if you have questions.`,
        type: 'leave_status',
        targetRole: 'all',
        targetUserId: empId,
        actionUrl: '/leaves',
      });

      loadHrData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to reject leave request');
    }
  };

  // -------------------------------------------------------------------------
  // Handlers: Office Poll & Announcement Creation, Editing & Removal
  // -------------------------------------------------------------------------
  const handleCreateOfficePoll = async (data) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const expiry = data.date_end || tomorrow;
      const isPoll = data.type === 'poll';

      let htmlContent = '';
      if (isPoll) {
        htmlContent = `<p>${(data.description || '').replace(/\n/g, '<br/>')}</p><p><strong>Options:</strong> ${(data.options || []).filter(Boolean).join(', ')}</p>`;
      } else {
        htmlContent = `<p><strong>Category:</strong> ${data.category || 'General'} | <strong>Priority:</strong> ${data.priority || 'Normal'}</p>${
          data.target_dept ? `<p><strong>Target Department:</strong> ${data.target_dept}</p>` : ''
        }<div style="margin-top: 8px;">${(data.description || '').replace(/\n/g, '<br/>')}</div>`;
      }

      if (data.id) {
        // Edit existing poll / announcement
        await callOdooKw('hr.announcement', 'write', [
          [data.id],
          {
            announcement_reason: data.title,
            announcement: htmlContent,
            date_start: data.date_start || today,
            date_end: expiry,
          },
        ]);
        toast.success(isPoll ? 'Poll updated successfully!' : 'Announcement updated successfully!');
      } else {
        // Create new poll / announcement
        await callOdooKw('hr.announcement', 'create', [
          {
            name: isPoll ? `POLL-${Date.now().toString().slice(-4)}` : `ANN-${Date.now().toString().slice(-4)}`,
            announcement_reason: data.title,
            announcement: htmlContent,
            is_announcement: true,
            date_start: data.date_start || today,
            date_end: expiry,
            state: 'approved',
          },
        ]);

        toast.success(
          isPoll
            ? 'New Office Poll published to current employee portal!'
            : 'Company Announcement broadcasted successfully!'
        );

        createNotification({
          title: isPoll ? `Poll: ${data.title}` : `Announcement: ${data.title}`,
          message: data.description
            ? (data.description.length > 120 ? data.description.slice(0, 120) + '...' : data.description)
            : (isPoll ? 'HR has published a new workplace poll. Cast your vote!' : 'New official company announcement published by HR.'),
          type: isPoll ? 'poll' : 'announcement',
          targetRole: 'all',
          actionUrl: '/polls',
        });
      }

      setCreatePollModalOpen(false);
      setEditingPollPost(null);
      loadHrData();
    } catch (err) {
      console.error(err);
      toast.error(data.id ? 'Failed to update in Odoo backend' : 'Failed to create in Odoo backend');
    }
  };

  const handleDeleteOfficePoll = async (post) => {
    const label = post.announcement_reason || post.name || 'this item';
    if (!window.confirm(`Are you sure you want to remove "${label}"?`)) return;

    try {
      await callOdooKw('hr.announcement', 'unlink', [[post.id]]);
      setAnnouncements((prev) => prev.filter((a) => a.id !== post.id));
      toast.success(`Removed "${label}"`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to remove item from Odoo backend');
    }
  };

  // -------------------------------------------------------------------------
  // Handlers: PMS Cronjob Execution
  // -------------------------------------------------------------------------
  const handleTriggerPmsCron = async () => {
    try {
      await callOdooKw('quarterly.review', 'cron_quarterly_review_create', []);
      toast.success('PMS Review Cronjob executed successfully!');
      loadHrData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to run PMS cronjob');
    }
  };

  // Available attendance months (current + past months from records)
  const availableAttendanceMonths = useMemo(() => {
    const monthSet = new Set();
    const nowDt = new Date();
    monthSet.add(`${nowDt.getFullYear()}-${String(nowDt.getMonth() + 1).padStart(2, '0')}`);
    attendances.forEach((a) => {
      if (!a.check_in) return;
      const d = new Date(a.check_in.replace(' ', 'T') + 'Z');
      if (!Number.isNaN(d.getTime())) {
        monthSet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      }
    });
    return Array.from(monthSet)
      .sort((a, b) => b.localeCompare(a))
      .map((ym) => {
        const [y, m] = ym.split('-').map(Number);
        const label = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        return { value: ym, label };
      });
  }, [attendances]);

  // -------------------------------------------------------------------------
  // Helper: Employee Stats Calculation
  // -------------------------------------------------------------------------
  const getEmployeeStats = useCallback((empId) => {
    const targetId = Number(empId);
    const allEmpAtts = attendances.filter((a) => {
      const attEmpId = Number(Array.isArray(a.employee_id) ? a.employee_id[0] : a.employee_id);
      return attEmpId === targetId;
    });

    const empAtts = attendanceMonth === 'ALL'
      ? allEmpAtts
      : allEmpAtts.filter((a) => {
          if (!a.check_in) return false;
          const d = new Date(a.check_in.replace(' ', 'T') + 'Z');
          const ym = !Number.isNaN(d.getTime())
            ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
            : a.check_in.slice(0, 7);
          return ym === attendanceMonth;
        });

    const uniqueDays = new Set();
    empAtts.forEach((a) => {
      if (a.check_in) {
        const d = new Date(a.check_in.replace(' ', 'T') + 'Z');
        if (!Number.isNaN(d.getTime())) {
          uniqueDays.add(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
        } else {
          uniqueDays.add(a.check_in.split(' ')[0]);
        }
      }
    });
    const totalPresentDays = uniqueDays.size;

    const completedAtts = empAtts.filter((a) => Boolean(a.check_out));
    const completedDays = new Set();
    const totalHours = completedAtts.reduce((acc, a) => {
      let hrs = Number(a.worked_hours) || 0;
      if (hrs <= 0 && a.check_in && a.check_out) {
        const cin = new Date(a.check_in.replace(' ', 'T') + 'Z').getTime();
        const cout = new Date(a.check_out.replace(' ', 'T') + 'Z').getTime();
        if (!Number.isNaN(cin) && !Number.isNaN(cout) && cout > cin) {
          hrs = (cout - cin) / 3600000;
        }
      }
      if (hrs > 0 && a.check_in) {
        const d = new Date(a.check_in.replace(' ', 'T') + 'Z');
        completedDays.add(
          !Number.isNaN(d.getTime())
            ? `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
            : a.check_in.split(' ')[0]
        );
      }
      return acc + hrs;
    }, 0);
    const avgDivisor = completedDays.size || totalPresentDays;
    const avgHours = avgDivisor > 0 ? (totalHours / avgDivisor).toFixed(1) : '0.0';

    const empAllocs = allocations.filter((al) => {
      const alEmpId = Number(Array.isArray(al.employee_id) ? al.employee_id[0] : al.employee_id);
      return alEmpId === targetId;
    });
    const totalAllocated = empAllocs.reduce((acc, al) => acc + (Number(al.number_of_days) || 0), 0) || 12;

    const empLeaves = leaves.filter((l) => {
      const lvEmpId = Number(Array.isArray(l.employee_id) ? l.employee_id[0] : l.employee_id);
      return lvEmpId === targetId && (l.state === 'validate' || l.state === 'validate1');
    });
    const totalTaken = empLeaves.reduce((acc, l) => acc + (Number(l.number_of_days) || 0), 0);
    const remainingLeaves = Math.max(0, totalAllocated - totalTaken);

    let paidTaken = 0;
    let sickTaken = 0;
    let wfhTaken = 0;
    empLeaves.forEach((l) => {
      const typeName = Array.isArray(l.holiday_status_id) ? l.holiday_status_id[1].toLowerCase() : '';
      const days = Number(l.number_of_days) || 0;
      if (typeName.includes('sick') || typeName.includes('medical')) {
        sickTaken += days;
      } else if (typeName.includes('wfh') || typeName.includes('home') || typeName.includes('remote')) {
        wfhTaken += days;
      } else {
        paidTaken += days;
      }
    });

    const leavesTaken = Math.max(0, totalTaken - wfhTaken);
    const remainingPaid = Math.max(0, 3 - paidTaken);
    const remainingSick = Math.max(0, 3 - sickTaken);
    const remainingWfh = Math.max(0, 6 - wfhTaken);

    const isCurrentlyClockedIn = allEmpAtts.some((a) => !a.check_out);
    const latestAttendance = empAtts[0] || allEmpAtts[0] || null;

    return {
      totalPresentDays,
      avgHours,
      totalAllocated,
      totalTaken,
      leavesTaken,
      wfhTaken,
      remainingLeaves,
      remainingPaid,
      remainingSick,
      remainingWfh,
      isCurrentlyClockedIn,
      latestAttendance,
      totalLogs: empAtts.length,
      records: empAtts,
    };
  }, [attendances, attendanceMonth, allocations, leaves]);

  // -------------------------------------------------------------------------
  // Helper: Poll Stats, Turnout & Option Breakdown
  // -------------------------------------------------------------------------
  const getPollStats = (ann) => {
    const content = ann.announcement || '';
    let rawOptionsStr = '';
    const m = content.match(/Options:\s*(?:<\/strong>)?\s*([^<]+)/i);
    if (m && m[1]) {
      rawOptionsStr = m[1];
    } else {
      const text = content.replace(/<[^>]+>/g, ' ');
      const m2 = text.match(/Options:\s*([^\n\r]+)/i);
      if (m2 && m2[1]) rawOptionsStr = m2[1];
    }

    let optItems = rawOptionsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (optItems.length === 0) {
      optItems = ['Yes', 'No'];
    }

    // Strictly count CURRENT active employees only for office poll turnout and not-voted lists
    const activePollStaff = employees.filter(isCurrentEmployee);

    // Read stored ballots from localStorage
    let ballots = {}; // { [empId]: optionId }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const savedBallots = localStorage.getItem(`odoo_poll_ballots_${ann.id}`);
        if (savedBallots) {
          ballots = JSON.parse(savedBallots);
        } else {
          activePollStaff.forEach((emp) => {
            const userVote = localStorage.getItem(`odoo_poll_user_${ann.id}_${emp.id}`);
            if (userVote) ballots[emp.id] = userVote;
          });
        }
      }
    } catch (_) {}

    // Find voted employees and not-voted employees among current staff
    const votedEmployees = activePollStaff
      .filter((emp) => Boolean(ballots[emp.id]))
      .map((emp) => {
        const optId = ballots[emp.id];
        const optIndex = optItems.findIndex((_, idx) => `opt-${idx}` === optId);
        const letter = optIndex >= 0 ? String.fromCharCode(65 + optIndex) : '?';
        const label = optIndex >= 0 ? optItems[optIndex].replace(/^Option\s+[A-Z]:\s*/i, '').trim() : 'Voted';
        return {
          ...emp,
          optionId: optId,
          letter,
          optionLabel: label,
        };
      });

    const notVotedEmployees = activePollStaff.filter((emp) => !ballots[emp.id]);

    const totalHeadcount = activePollStaff.length || 1;
    const votedCount = votedEmployees.length;
    const notVotedCount = notVotedEmployees.length;
    const votedPercentage = Math.round((votedCount / totalHeadcount) * 100);
    const notVotedPercentage = 100 - votedPercentage;

    // Per option breakdown
    const options = optItems.map((optText, idx) => {
      const optId = `opt-${idx}`;
      const cleanLabel = optText.replace(/^Option\s+[A-Z]:\s*/i, '').trim();
      const letter = String.fromCharCode(65 + idx);
      const voters = votedEmployees.filter((e) => e.optionId === optId);
      const votes = voters.length;
      const percentage = votedCount > 0 ? Math.round((votes / votedCount) * 100) : 0;
      const turnoutShare = Math.round((votes / totalHeadcount) * 100);

      return {
        id: optId,
        letter,
        label: cleanLabel || optText,
        votes,
        percentage,
        turnoutShare,
        voters,
      };
    });

    const maxVotes = Math.max(...options.map((o) => o.votes), 1);

    return {
      options,
      totalHeadcount,
      votedCount,
      notVotedCount,
      votedPercentage,
      notVotedPercentage,
      votedEmployees,
      notVotedEmployees,
      maxVotes,
      ballots,
    };
  };

  // HR Record Vote on behalf of employee
  const handleHrRecordVote = (pollId, empId, optionId) => {
    try {
      const ballotsKey = `odoo_poll_ballots_${pollId}`;
      const storageKey = `odoo_poll_votes_${pollId}`;
      const userKey = `odoo_poll_user_${pollId}_${empId}`;

      let ballots = {};
      const savedBallots = localStorage.getItem(ballotsKey);
      if (savedBallots) ballots = JSON.parse(savedBallots);

      ballots[empId] = optionId;

      const counts = {};
      Object.values(ballots).forEach((opt) => {
        counts[opt] = (counts[opt] || 0) + 1;
      });

      localStorage.setItem(ballotsKey, JSON.stringify(ballots));
      localStorage.setItem(storageKey, JSON.stringify(counts));
      localStorage.setItem(userKey, optionId);

      setBallotsRevision((prev) => prev + 1);

      if (voterInspectorModal && voterInspectorModal.pollId === pollId) {
        const updatedStats = getPollStats({ id: pollId, announcement: voterInspectorModal.announcement });
        let updatedList = [];
        if (voterInspectorModal.filterType === 'voted') {
          updatedList = updatedStats.votedEmployees;
        } else if (voterInspectorModal.filterType === 'not_voted') {
          updatedList = updatedStats.notVotedEmployees;
        } else {
          const opt = updatedStats.options.find((o) => o.id === voterInspectorModal.optionId);
          updatedList = opt ? opt.voters : [];
        }
        setVoterInspectorModal({
          ...voterInspectorModal,
          employeesList: updatedList,
          stats: updatedStats,
        });
      }

      toast.success('Ballot recorded successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to update ballot');
    }
  };

  // HR Clear Vote
  const handleHrClearVote = (pollId, empId) => {
    try {
      const ballotsKey = `odoo_poll_ballots_${pollId}`;
      const storageKey = `odoo_poll_votes_${pollId}`;
      const userKey = `odoo_poll_user_${pollId}_${empId}`;

      let ballots = {};
      const savedBallots = localStorage.getItem(ballotsKey);
      if (savedBallots) ballots = JSON.parse(savedBallots);

      delete ballots[empId];

      const counts = {};
      Object.values(ballots).forEach((opt) => {
        counts[opt] = (counts[opt] || 0) + 1;
      });

      localStorage.setItem(ballotsKey, JSON.stringify(ballots));
      localStorage.setItem(storageKey, JSON.stringify(counts));
      localStorage.removeItem(userKey);

      setBallotsRevision((prev) => prev + 1);

      if (voterInspectorModal && voterInspectorModal.pollId === pollId) {
        const updatedStats = getPollStats({ id: pollId, announcement: voterInspectorModal.announcement });
        let updatedList = [];
        if (voterInspectorModal.filterType === 'voted') {
          updatedList = updatedStats.votedEmployees;
        } else if (voterInspectorModal.filterType === 'not_voted') {
          updatedList = updatedStats.notVotedEmployees;
        } else {
          const opt = updatedStats.options.find((o) => o.id === voterInspectorModal.optionId);
          updatedList = opt ? opt.voters : [];
        }
        setVoterInspectorModal({
          ...voterInspectorModal,
          employeesList: updatedList,
          stats: updatedStats,
        });
      }

      toast.success('Vote removed');
    } catch (err) {
      console.error(err);
    }
  };

  const currentEmployees = useMemo(() => employees.filter(isCurrentEmployee), [employees]);

  // Main HR Dashboard Attendance view focuses cleanly on CURRENT staff
  const filteredEmployees = useMemo(() => {
    const q = attendanceSearchQuery.toLowerCase().trim();
    if (!q) return currentEmployees;
    return currentEmployees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(q) ||
        (emp.roleLabel || '').toLowerCase().includes(q) ||
        (emp.job_title || '').toLowerCase().includes(q)
    );
  }, [currentEmployees, attendanceSearchQuery]);

  const selectedEmployee = useMemo(() => {
    return selectedEmployeeId ? employees.find((e) => e.id === selectedEmployeeId) : null;
  }, [employees, selectedEmployeeId]);

  const selectedEmpStats = useMemo(() => {
    return selectedEmployee ? getEmployeeStats(selectedEmployee.id) : null;
  }, [selectedEmployee, getEmployeeStats]);

  // Filtered announcements/polls for Tab 3 (No 'all')
  const displayedAnnouncements = useMemo(() => {
    if (pollFilter === 'announcements') {
      return announcements.filter(
        (a) => !a.name?.startsWith('POLL-') && !(a.announcement && /Options:\s*/i.test(a.announcement))
      );
    }
    return announcements.filter(
      (a) => a.name?.startsWith('POLL-') || (a.announcement && /Options:\s*/i.test(a.announcement))
    );
  }, [announcements, pollFilter]);

  // Executive KPI summary numbers
  const totalEmployeesCount = currentEmployees.length;
  const presentTodayCount = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const activeIds = new Set(currentEmployees.map((e) => Number(e.id)));
    const presentIds = new Set();
    attendances.forEach((a) => {
      const empId = Number(Array.isArray(a.employee_id) ? a.employee_id[0] : a.employee_id);
      const checkDate = a.check_in ? a.check_in.split(' ')[0] : '';
      if (empId && activeIds.has(empId) && (!a.check_out || checkDate === todayStr)) {
        presentIds.add(empId);
      }
    });
    return presentIds.size;
  }, [attendances, currentEmployees]);
  const pendingLeavesCount = leaves.filter((l) => l.state === 'confirm').length;

  const SECTION_META = {
    dashboard: { title: 'HR Dashboard' },
    attendance: { title: 'Team Attendance' },
    analytics: { title: 'Workforce Analytics' },
    leaves: { title: 'Leave & WFH Approvals' },
    polls: { title: 'Office Polls & Announcements' },
    pms: { title: 'PMS Form & Appraisals' },
    employees: { title: 'Current & Past Employees' },
    tickets: { title: 'HR Support Tickets' },
    profiles: { title: 'Employee Profiles' },
    onboarding: { title: 'Onboarding & Offboarding' },
  };
  const currentMeta = SECTION_META[activeTab] || SECTION_META.dashboard;

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex text-slate-800 font-sans antialiased">
      {/* 1. Sidebar */}
      <Sidebar />

      {/* 2. Main Content */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-y-auto">
        <TopNavbar user={sessionUser} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Compact Page Header Strip (Attendance renders its KPIs inside HrHeroShell; all other tabs render their own unified HrHeroShell) */}
          {(activeTab === 'attendance' || (activeTab === 'pms' && selectedReviewId)) && (
            <HrHeroShell title={currentMeta.title} onSync={loadHrData} isLoading={isLoading}>
              {activeTab === 'attendance' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="p-4.5 rounded-2xl bg-white border border-orange-200/80 shadow-2xs">
                    <span className="text-[10px] font-black text-orange-700 uppercase tracking-wider">
                      Current Staff
                    </span>
                    <div className="text-2xl font-black text-slate-900 mt-1">{totalEmployeesCount}</div>
                  </div>
                  <div className="p-4.5 rounded-2xl bg-white border border-orange-200/80 shadow-2xs">
                    <span className="text-[10px] font-black text-orange-700 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                      Present Today
                    </span>
                    <div className="text-2xl font-black text-slate-900 mt-1">
                      {presentTodayCount} Present
                    </div>
                  </div>
                  <div className="p-4.5 rounded-2xl bg-white border border-orange-200/80 shadow-2xs">
                    <span className="text-[10px] font-black text-orange-700 uppercase tracking-wider">
                      Pending Leaves &amp; WFH
                    </span>
                    <div className="text-2xl font-black text-slate-900 mt-1">
                      {pendingLeavesCount} Requests
                    </div>
                  </div>
                  <div className="p-4.5 rounded-2xl bg-white border border-orange-200/80 shadow-2xs">
                    <span className="text-[10px] font-black text-orange-700 uppercase tracking-wider">
                      PMS Received / Sent
                    </span>
                    <div className="text-2xl font-black text-slate-900 mt-1">
                      {appraisals.filter((r) => r.state === 'submit_manager' || r.state === 'done').length} / {appraisals.length}
                    </div>
                  </div>
                </div>
              )}
            </HrHeroShell>
          )}

          {/* TAB 0: EXCLUSIVE HR EXECUTIVE DASHBOARD */}
          {activeTab === 'dashboard' && (
            <HrDashboardTab
              employees={employees}
              currentEmployees={currentEmployees}
              departments={departments}
              attendances={attendances}
              leaves={leaves}
              announcements={announcements}
              appraisals={appraisals}
              hrTickets={hrTickets}
              timesheets={timesheets}
              onOpenTab={(tabId) => setActiveTab(tabId)}
              onSelectEmployeeAttendance={(empId) => {
                if (empId) setSelectedEmployeeId(empId);
                setActiveTab('attendance');
              }}
              onApproveLeave={handleApproveLeave}
              onRejectLeave={handleRejectLeave}
              onOpenOnboardModal={() => setOnboardModalOpen(true)}
              onOpenPollModal={() => {
                setEditingPollPost(null);
                setCreatePollModalOpen(true);
              }}
              onOpenReview={(id) => setSelectedReviewId(id)}
              headerTitle={currentMeta.title}
              onSync={loadHrData}
              isLoading={isLoading}
            />
          )}

          {/* TAB 1: CURRENT EMPLOYEES ATTENDANCE (VIEW & EDIT) */}
          {activeTab === 'attendance' && (
            <HrAttendanceTab
              employees={currentEmployees}
              filteredEmployees={filteredEmployees}
              selectedEmployeeId={selectedEmployeeId}
              setSelectedEmployeeId={setSelectedEmployeeId}
              selectedEmployee={selectedEmployee}
              selectedEmpStats={selectedEmpStats}
              attendanceSearchQuery={attendanceSearchQuery}
              setAttendanceSearchQuery={setAttendanceSearchQuery}
              attendanceMonth={attendanceMonth}
              setAttendanceMonth={setAttendanceMonth}
              availableAttendanceMonths={availableAttendanceMonths}
              getEmployeeStats={getEmployeeStats}
              onEditAttendance={(att) => setEditAttendanceModal(att)}
              attendances={attendances}
              leaves={leaves}
              allocations={allocations}
              projects={projects}
              timesheets={timesheets}
              departments={departments}
              onOpenAnalytics={(empId) => {
                if (empId) setSelectedEmployeeId(empId);
                setActiveTab('analytics');
              }}
            />
          )}

          {/* TAB: WORKFORCE ANALYTICS & 5 CORE GRAPHS (Current Workforce) */}
          {activeTab === 'analytics' && (
            <HrAnalyticsTab
              employees={currentEmployees}
              attendances={attendances}
              leaves={leaves}
              allocations={allocations}
              projects={projects}
              timesheets={timesheets}
              departments={departments}
              initialSelectedEmployeeId={selectedEmployeeId}
              headerTitle={currentMeta.title}
              onSync={loadHrData}
              isLoading={isLoading}
            />
          )}

          {/* TAB 2: LEAVE & WFH APPROVALS & REJECTIONS */}
          {activeTab === 'leaves' && (
            <HrLeavesTab
              leaves={leaves}
              employees={employees}
              leaveStatusFilter={leaveStatusFilter}
              setLeaveStatusFilter={setLeaveStatusFilter}
              onApprove={handleApproveLeave}
              onReject={handleRejectLeave}
              headerTitle={currentMeta.title}
              onSync={loadHrData}
              isLoading={isLoading}
            />
          )}

          {/* TAB 3: OFFICE POLLS & ANNOUNCEMENTS */}
          {activeTab === 'polls' && (
            <HrPollsTab
              announcements={announcements}
              displayedAnnouncements={displayedAnnouncements}
              pollFilter={pollFilter}
              setPollFilter={setPollFilter}
              getPollStats={getPollStats}
              onCreateClick={() => {
                setEditingPollPost(null);
                setCreatePollModalOpen(true);
              }}
              onEditPost={(post) => {
                setEditingPollPost(post);
                setCreatePollModalOpen(true);
              }}
              onDeletePost={handleDeleteOfficePoll}
              onInspectVoters={(modalData) => setVoterInspectorModal(modalData)}
              headerTitle={currentMeta.title}
              onSync={loadHrData}
              isLoading={isLoading}
            />
          )}

          {/* TAB 4: PMS (PERFORMANCE MANAGEMENT SYSTEM) */}
          {activeTab === 'pms' && (
            selectedReviewId ? (
              <QuarterlyReviewStudio
                reviewId={selectedReviewId}
                inline={true}
                onBack={() => setSelectedReviewId(null)}
                currentUser={sessionUser}
                onSuccess={loadHrData}
              />
            ) : (
              <HrPmsTab
                reviews={appraisals}
                employees={currentEmployees}
                departments={departments}
                currentUser={sessionUser}
                onOpenReview={(id) => setSelectedReviewId(id)}
                onOpenDispatchModal={() => {
                  if (sessionUser?.role === 'hr_officer') {
                    toast.error('Access Restricted: Dispatching new PMS review cycles is reserved for HR Administrators.');
                    return;
                  }
                  setDispatchPmsModalOpen(true);
                }}
                onTriggerCron={handleTriggerPmsCron}
                onRefresh={loadHrData}
                headerTitle={currentMeta.title}
                onSync={loadHrData}
                isLoading={isLoading}
              />
            )
          )}

          {/* TAB: DEDICATED EMPLOYEE PROFILES & MANAGER ASSIGNMENT */}
          {activeTab === 'profiles' && (
            <HrEmployeeProfilesTab
              employees={employees}
              departments={departments}
              onSync={loadHrData}
              isLoading={isLoading}
            />
          )}

          {/* TAB: DEDICATED CURRENT & PAST EMPLOYEES ROSTER PAGE */}
          {activeTab === 'employees' && (
            <HrEmployeesRosterTab
              employees={employees}
              departments={departments}
              attendances={attendances}
              leaves={leaves}
              onOpenEmployeeAttendance={(empId) => {
                setSelectedEmployeeId(empId);
                setActiveTab('attendance');
              }}
              onOpenAnalytics={(empId) => {
                if (empId) setSelectedEmployeeId(empId);
                setActiveTab('analytics');
              }}
              onOpenOffboardModal={() => {
                if (sessionUser?.role === 'hr_officer') {
                  toast.error('Access Restricted: Initiating employee offboarding is reserved for HR Administrators.');
                  return;
                }
                setOffboardModalOpen(true);
              }}
              headerTitle={currentMeta.title}
              onSync={loadHrData}
              isLoading={isLoading}
            />
          )}

          {/* TAB: HR SUPPORT TICKETS (OPEN / IN PROGRESS / RESOLVED / CLOSED) */}
          {activeTab === 'tickets' && (
            <HrTicketsTab
              tickets={hrTickets}
              onRefreshTickets={() => reloadHrTickets({ silent: false, toastMessage: 'HR tickets reloaded' })}
              currentUser={sessionUser}
              headerTitle={currentMeta.title}
              onSync={loadHrData}
              isLoading={isLoading}
            />
          )}

          {/* TAB 5: ONBOARDING & OFFBOARDING LIFECYCLE */}
          {activeTab === 'onboarding' && (
            <HrOnboardingTab
              employees={employees}
              departments={departments}
              onOpenOnboardModal={() => setOnboardModalOpen(true)}
              onOpenOffboardModal={() => {
                if (sessionUser?.role === 'hr_officer') {
                  toast.error('Access Restricted: Initiating employee offboarding is reserved for HR Administrators.');
                  return;
                }
                setOffboardModalOpen(true);
              }}
              onPreviewEmail={(rec) => setEmailPreviewRecord(rec)}
              onRefreshEmployees={loadHrData}
              headerTitle={currentMeta.title}
              onSync={loadHrData}
              isLoading={isLoading}
            />
          )}
        </main>
      </div>

      {/* ============================================================== */}
      {/* MODALS                                                         */}
      {/* ============================================================== */}
      {editAttendanceModal && (
        <EditAttendanceModal
          modalData={editAttendanceModal}
          onClose={() => setEditAttendanceModal(null)}
          onSave={handleSaveAttendanceEdit}
        />
      )}

      {createPollModalOpen && (
        <CreatePollModal
          key={editingPollPost?.id || 'create-poll'}
          departments={departments}
          initialData={editingPollPost}
          onClose={() => {
            setCreatePollModalOpen(false);
            setEditingPollPost(null);
          }}
          onSubmit={handleCreateOfficePoll}
        />
      )}

      {dispatchPmsModalOpen && (
        <DispatchPmsModal
          isOpen={dispatchPmsModalOpen}
          onClose={() => setDispatchPmsModalOpen(false)}
          employees={currentEmployees}
          departments={departments}
          reviews={appraisals}
          onSuccess={loadHrData}
        />
      )}

      {voterInspectorModal && (
        <VoterInspectorModal
          data={voterInspectorModal}
          onClose={() => setVoterInspectorModal(null)}
          onRecordVote={(empId, optId) =>
            handleHrRecordVote(voterInspectorModal.pollId, empId, optId)
          }
          onClearVote={(empId) =>
            handleHrClearVote(voterInspectorModal.pollId, empId)
          }
        />
      )}

      {onboardModalOpen && (
        <HrOnboardEmployeeModal
          isOpen={onboardModalOpen}
          onClose={() => setOnboardModalOpen(false)}
          departments={departments}
          onEmployeeOnboarded={(rec) => {
            loadHrData();
            setEmailPreviewRecord(rec);
          }}
        />
      )}

      {offboardModalOpen && (
        <HrOffboardEmployeeModal
          isOpen={offboardModalOpen}
          onClose={() => setOffboardModalOpen(false)}
          employees={currentEmployees}
          onOffboardingInitiated={() => loadHrData()}
        />
      )}

      {emailPreviewRecord && (
        <HrOnboardingEmailPreviewModal
          isOpen={Boolean(emailPreviewRecord)}
          record={emailPreviewRecord}
          onClose={() => setEmailPreviewRecord(null)}
        />
      )}
    </div>
  );
}
