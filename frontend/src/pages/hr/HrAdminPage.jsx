// src/pages/hr/HrAdminPage.jsx
// Dedicated HR Administration Hub for Latitude TechnoLabs
// Features: All Employees Attendance Management & Editing, Leave & WFH Approvals/Rejections,
// Office Poll Creation, and PMS (Performance Management System) Form Creation.

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { callOdooKw } from '../../services/api/apiSlice';
import { getStoredSession } from '../../services/authService';
import {
  Shield,
  Clock,
  CalendarCheck,
  Vote,
  Award,
  RefreshCw,
  UserPlus,
  BarChart3,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createNotification } from '../../services/notificationService';

// Tab Components
import HrAttendanceTab from '../../components/hr/tabs/HrAttendanceTab';
import HrAnalyticsTab from '../../components/hr/tabs/HrAnalyticsTab';
import HrLeavesTab from '../../components/hr/tabs/HrLeavesTab';
import HrPollsTab from '../../components/hr/tabs/HrPollsTab';
import HrPmsTab from '../../components/hr/tabs/HrPmsTab';
import HrOnboardingTab from '../../components/hr/tabs/HrOnboardingTab';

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

  // Active top-level HR workspace tab: 'attendance' | 'leaves' | 'polls' | 'pms'
  const [activeTab, setActiveTab] = useState('attendance');
  const [isLoading, setIsLoading] = useState(true);

  // Data states
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [appraisals, setAppraisals] = useState([]);
  const [projects, setProjects] = useState([]);
  const [timesheets, setTimesheets] = useState([]);

  // Selected Employee for Attendance Drill-down View
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [attendanceSearchQuery, setAttendanceSearchQuery] = useState('');

  // Modals
  const [editAttendanceModal, setEditAttendanceModal] = useState(null);
  const [createPollModalOpen, setCreatePollModalOpen] = useState(false);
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
    try {
      // 1. Fetch employees
      const empsRes = await callOdooKw('hr.employee', 'search_read', [[]], {
        fields: ['id', 'name', 'work_email', 'job_title', 'department_id', 'work_location'],
        order: 'name asc',
      });
      if (Array.isArray(empsRes)) setEmployees(empsRes);

      // 2. Fetch departments
      const deptsRes = await callOdooKw('hr.department', 'search_read', [[]], {
        fields: ['id', 'name', 'total_employee'],
        order: 'name asc',
      });
      if (Array.isArray(deptsRes)) setDepartments(deptsRes);

      // 3. Fetch all employees' attendance
      const attsRes = await callOdooKw('hr.attendance', 'search_read', [[]], {
        fields: ['id', 'employee_id', 'department_id', 'check_in', 'check_out', 'worked_hours'],
        order: 'check_in desc',
        limit: 1000,
      });
      if (Array.isArray(attsRes)) setAttendances(attsRes);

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
      if (Array.isArray(appRes)) setAppraisals(appRes);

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
        title: '🏖️ Your Leave Request Was Approved!',
        message: `Great news! Your ${leaveType} application for ${empName} (${targetLeave?.number_of_days || 1} day(s)) has been approved by HR Administration.`,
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
        title: '❌ Leave Application Rejected',
        message: `Your ${leaveType} request for ${empName} was not approved by HR Administration. Please contact HR if you have any questions.`,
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
  // Handlers: Office Poll & Announcement Creation
  // -------------------------------------------------------------------------
  const handleCreateOfficePoll = async (data) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const expiry = data.date_end || today;
      const isPoll = data.type === 'poll';

      let htmlContent = '';
      if (isPoll) {
        htmlContent = `<p>${(data.description || '').replace(/\n/g, '<br/>')}</p><p><strong>Options:</strong> ${(data.options || []).filter(Boolean).join(', ')}</p>`;
      } else {
        htmlContent = `<p><strong>Category:</strong> ${data.category || 'General'} | <strong>Priority:</strong> ${data.priority || 'Normal'}</p>${
          data.target_dept ? `<p><strong>Target Department:</strong> ${data.target_dept}</p>` : ''
        }<div style="margin-top: 8px;">${(data.description || '').replace(/\n/g, '<br/>')}</div>`;
      }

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
          ? 'New Office Poll published to employee portal!'
          : 'Company Announcement broadcasted successfully!'
      );

      // Broadcast company-wide notification to all employees
      createNotification({
        title: isPoll
          ? `📊 New Office Pulse Poll: ${data.title}`
          : `📢 Company Announcement: ${data.title}`,
        message: data.description
          ? (data.description.length > 120 ? data.description.slice(0, 120) + '...' : data.description)
          : (isPoll ? 'HR has published a new workplace poll. Cast your vote!' : 'New official company announcement published by HR.'),
        type: isPoll ? 'poll' : 'announcement',
        targetRole: 'all',
        actionUrl: '/voting',
      });

      setCreatePollModalOpen(false);
      loadHrData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to create in Odoo backend');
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

  // -------------------------------------------------------------------------
  // Helper: Employee Stats Calculation
  // -------------------------------------------------------------------------
  const getEmployeeStats = useCallback((empId) => {
    const empAtts = attendances.filter(
      (a) => a.employee_id && (a.employee_id[0] === empId || a.employee_id === empId)
    );

    const uniqueDays = new Set();
    empAtts.forEach((a) => {
      if (a.check_in) {
        uniqueDays.add(a.check_in.split(' ')[0]);
      }
    });
    const totalPresentDays = uniqueDays.size;

    const completedAtts = empAtts.filter((a) => Boolean(a.check_out));
    const totalHours = completedAtts.reduce((acc, a) => acc + (Number(a.worked_hours) || 0), 0);
    const avgHours = completedAtts.length > 0 ? (totalHours / completedAtts.length).toFixed(1) : '0.0';

    const empAllocs = allocations.filter(
      (al) => al.employee_id && (al.employee_id[0] === empId || al.employee_id === empId)
    );
    const totalAllocated = empAllocs.reduce((acc, al) => acc + (Number(al.number_of_days) || 0), 0) || 12;

    const empLeaves = leaves.filter(
      (l) =>
        l.employee_id &&
        (l.employee_id[0] === empId || l.employee_id === empId) &&
        (l.state === 'validate' || l.state === 'validate1')
    );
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
      } else if (typeName.includes('wfh') || typeName.includes('home')) {
        wfhTaken += days;
      } else {
        paidTaken += days;
      }
    });

    const remainingPaid = Math.max(0, 3 - paidTaken);
    const remainingSick = Math.max(0, 3 - sickTaken);
    const remainingWfh = Math.max(0, 6 - wfhTaken);

    const isCurrentlyClockedIn = empAtts.some((a) => !a.check_out);
    const latestAttendance = empAtts[0] || null;

    return {
      totalPresentDays,
      avgHours,
      totalAllocated,
      totalTaken,
      remainingLeaves,
      remainingPaid,
      remainingSick,
      remainingWfh,
      isCurrentlyClockedIn,
      latestAttendance,
      totalLogs: empAtts.length,
      records: empAtts,
    };
  }, [attendances, allocations, leaves]);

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

    // Read stored ballots from localStorage
    let ballots = {}; // { [empId]: optionId }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const savedBallots = localStorage.getItem(`odoo_poll_ballots_${ann.id}`);
        if (savedBallots) {
          ballots = JSON.parse(savedBallots);
        } else {
          employees.forEach((emp) => {
            const userVote = localStorage.getItem(`odoo_poll_user_${ann.id}_${emp.id}`);
            if (userVote) ballots[emp.id] = userVote;
          });
        }
      }
    } catch (_) {}

    // Find voted employees and not-voted employees
    const votedEmployees = employees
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

    const notVotedEmployees = employees.filter((emp) => !ballots[emp.id]);

    const totalHeadcount = employees.length || 1;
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

  // Filtered employees by name search
  const filteredEmployees = useMemo(() => {
    const q = attendanceSearchQuery.toLowerCase().trim();
    if (!q) return employees;
    return employees.filter((emp) => emp.name.toLowerCase().includes(q));
  }, [employees, attendanceSearchQuery]);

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
  const totalEmployeesCount = employees.length;
  const activeClockedInCount = attendances.filter((a) => !a.check_out).length;
  const pendingLeavesCount = leaves.filter((l) => l.state === 'confirm').length;

  return (
    <div className="min-h-screen bg-[#f4f7fb] flex text-slate-800 font-sans antialiased">
      {/* 1. Sidebar */}
      <Sidebar activeTab="hr-admin" />

      {/* 2. Main Content */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-y-auto">
        <TopNavbar user={sessionUser} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Executive Header Banner (Vibrant multi-accent pastel gradient, clean, professional) */}
          <div className="bg-gradient-to-r from-[#DDD6FE] via-[#BAE6FD] to-[#A7F3D0] rounded-3xl p-6 sm:p-7 text-slate-900 border border-slate-300/60 shadow-xs relative overflow-hidden">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/95 text-slate-900 text-xs font-bold shadow-2xs mb-2.5">
              <Shield size={13} className="text-purple-700" />
              <span>HR Administration &amp; People Operations Hub</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              HR Management Workspace
            </h1>
            <p className="text-xs sm:text-sm text-slate-800 mt-1 max-w-2xl font-semibold">
              Centralized workforce administration: Edit employee attendance, approve leave &amp; WFH requests, publish company polls, issue PMS appraisals, and manage employee onboarding &amp; offboarding.
            </p>
          </div>

          {/* Quick KPI Ribbon with vibrant, distinct, meaningful colored cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="p-4.5 rounded-2xl bg-[#BAE6FD] border border-[#7DD3FC] shadow-2xs">
              <span className="text-[10px] font-black text-sky-950 uppercase tracking-wider">
                Total Staff
              </span>
              <div className="text-2xl font-black text-sky-950 mt-1">{totalEmployeesCount}</div>
            </div>
            <div className="p-4.5 rounded-2xl bg-[#A7F3D0] border border-[#6EE7B7] shadow-2xs">
              <span className="text-[10px] font-black text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                Clocked In Now
              </span>
              <div className="text-2xl font-black text-emerald-950 mt-1">
                {activeClockedInCount} Active
              </div>
            </div>
            <div className="p-4.5 rounded-2xl bg-[#FDE68A] border border-[#FCD34D] shadow-2xs">
              <span className="text-[10px] font-black text-amber-950 uppercase tracking-wider">
                Pending Leaves &amp; WFH
              </span>
              <div className="text-2xl font-black text-amber-950 mt-1">
                {pendingLeavesCount} Requests
              </div>
            </div>
            <div className="p-4.5 rounded-2xl bg-[#DDD6FE] border border-[#C4B5FD] shadow-2xs">
              <span className="text-[10px] font-black text-purple-950 uppercase tracking-wider">
                PMS Appraisals
              </span>
              <div className="text-2xl font-black text-purple-950 mt-1">
                {appraisals.length} Cycles
              </div>
            </div>
          </div>

          {/* HR Module Workspace Navigation Tabs */}
          <div className="bg-slate-200/70 rounded-2xl p-2 shadow-2xs border border-slate-300/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'attendance', label: 'Attendance', icon: Clock, count: attendances.length },
                { id: 'analytics', label: 'Workforce Analytics & Graphs', icon: BarChart3, count: employees.length },
                {
                  id: 'leaves',
                  label: 'Leave & WFH Approvals',
                  icon: CalendarCheck,
                  count: pendingLeavesCount,
                  isAlert: pendingLeavesCount > 0,
                },
                { id: 'polls', label: 'Office Polls & Announcements', icon: Vote, count: announcements.length },
                { id: 'pms', label: 'PMS Form & Appraisals', icon: Award, count: appraisals.length },
                { id: 'onboarding', label: 'Onboarding & Offboarding', icon: UserPlus, count: null },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 text-white font-bold shadow-xs'
                        : 'bg-white/80 hover:bg-white text-slate-700 font-semibold border border-slate-200/60'
                    }`}
                  >
                    <Icon size={15} />
                    <span>{tab.label}</span>
                    {tab.count !== null && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : tab.isAlert
                            ? 'bg-[#FCE1E4] text-rose-900 border border-[#FADBD8]'
                            : 'bg-slate-200/80 text-slate-800'
                        }`}
                      >
                        {tab.isAlert ? `${tab.count} New` : tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={loadHrData}
              title="Refresh live Odoo records"
              className="p-2 rounded-xl bg-white text-slate-600 hover:text-slate-900 shadow-2xs border border-slate-200 transition-colors cursor-pointer mr-1 shrink-0"
            >
              <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>

          {/* TAB 1: ALL EMPLOYEES ATTENDANCE (VIEW & EDIT) */}
          {activeTab === 'attendance' && (
            <HrAttendanceTab
              employees={employees}
              filteredEmployees={filteredEmployees}
              selectedEmployeeId={selectedEmployeeId}
              setSelectedEmployeeId={setSelectedEmployeeId}
              selectedEmployee={selectedEmployee}
              selectedEmpStats={selectedEmpStats}
              attendanceSearchQuery={attendanceSearchQuery}
              setAttendanceSearchQuery={setAttendanceSearchQuery}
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

          {/* TAB: WORKFORCE ANALYTICS & 5 CORE GRAPHS */}
          {activeTab === 'analytics' && (
            <HrAnalyticsTab
              employees={employees}
              attendances={attendances}
              leaves={leaves}
              allocations={allocations}
              projects={projects}
              timesheets={timesheets}
              departments={departments}
              initialSelectedEmployeeId={selectedEmployeeId}
            />
          )}

          {/* TAB 2: LEAVE & WFH APPROVALS & REJECTIONS */}
          {activeTab === 'leaves' && (
            <HrLeavesTab
              leaves={leaves}
              leaveStatusFilter={leaveStatusFilter}
              setLeaveStatusFilter={setLeaveStatusFilter}
              onApprove={handleApproveLeave}
              onReject={handleRejectLeave}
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
              onCreateClick={() => setCreatePollModalOpen(true)}
              onInspectVoters={(modalData) => setVoterInspectorModal(modalData)}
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
                employees={employees}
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
              />
            )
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
          departments={departments}
          onClose={() => setCreatePollModalOpen(false)}
          onSubmit={handleCreateOfficePoll}
        />
      )}

      {dispatchPmsModalOpen && (
        <DispatchPmsModal
          isOpen={dispatchPmsModalOpen}
          onClose={() => setDispatchPmsModalOpen(false)}
          employees={employees}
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
          employees={employees}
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
