// src/components/hr/modals/DispatchPmsModal.jsx
// Enterprise Performance Management System (PMS) Dispatch Studio
// Clean, modern modal allowing HR to create and directly dispatch review cycles to selected employees.

import React, { useState, useMemo } from 'react';
import {
  X,
  Award,
  Send,
  CheckSquare,
  Square,
  Search,
  Calendar,
  Check,
  Users,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { callOdooKw } from '../../../services/api/apiSlice';
import { createNotification } from '../../../services/notificationService';
import {
  getAllEmployees,
  isCurrentEmployee,
  upsertStoredPmsReview,
} from '../../../services/employeeService';

export default function DispatchPmsModal({
  isOpen,
  onClose,
  employees = [],
  departments = [],
  reviews = [],
  onSuccess,
}) {
  const [selectedEmpIds, setSelectedEmpIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [selectedYear, setSelectedYear] = useState('2026');
  const [quarterName, setQuarterName] = useState('4'); // 1, 2, 3, 4
  const [startDate, setStartDate] = useState('2026-10-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [sendImmediately, setSendImmediately] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Helper to accurately extract year and quarter number from review records
  const getReviewPeriod = (rev) => {
    let year = '2026';
    if (rev.quarter_start_date) {
      year = rev.quarter_start_date.split('-')[0];
    } else if (rev.create_quarter_date) {
      year = rev.create_quarter_date.split('-')[0];
    }

    let qNumber = '4';
    if (rev.quarter_name) {
      const qStr = String(rev.quarter_name).trim();
      if (['1', '2', '3', '4'].includes(qStr)) qNumber = qStr;
      else if (qStr.toUpperCase() === 'Q1') qNumber = '1';
      else if (qStr.toUpperCase() === 'Q2') qNumber = '2';
      else if (qStr.toUpperCase() === 'Q3') qNumber = '3';
      else if (qStr.toUpperCase() === 'Q4') qNumber = '4';
    } else if (rev.quarter_start_date) {
      const month = parseInt(rev.quarter_start_date.split('-')[1], 10);
      if (month >= 1 && month <= 3) qNumber = '1';
      else if (month >= 4 && month <= 6) qNumber = '2';
      else if (month >= 7 && month <= 9) qNumber = '3';
      else if (month >= 10 && month <= 12) qNumber = '4';
    } else if (rev.create_quarter_date) {
      const month = parseInt(rev.create_quarter_date.split('-')[1], 10);
      if (month >= 1 && month <= 3) qNumber = '1';
      else if (month >= 4 && month <= 6) qNumber = '2';
      else if (month >= 7 && month <= 9) qNumber = '3';
      else if (month >= 10 && month <= 12) qNumber = '4';
    }

    return { year, qNumber };
  };

  // Map of employeeId -> review record for the selected quarter and year
  // A review cycle can only be run once per quarter per employee.
  const dispatchedMap = useMemo(() => {
    const map = new Map();
    (reviews || []).forEach((rev) => {
      const p = getReviewPeriod(rev);
      if (p.year === selectedYear && p.qNumber === quarterName) {
        const empId = Array.isArray(rev.name) ? rev.name[0] : (typeof rev.name === 'number' ? rev.name : null);
        if (empId) {
          map.set(Number(empId), rev);
        } else if (typeof rev.name === 'string') {
          const matched = employees.find((e) => e.name.toLowerCase() === rev.name.toLowerCase());
          if (matched) map.set(Number(matched.id), rev);
        }
      }
    });
    return map;
  }, [reviews, selectedYear, quarterName, employees]);

  // Strictly restrict PMS forms to current active company employees only
  const currentEmployees = useMemo(() => {
    return (employees || []).filter(isCurrentEmployee);
  }, [employees]);

  // Filtered employees based on search query and department filter
  const filteredEmployees = useMemo(() => {
    return currentEmployees.filter((emp) => {
      const matchSearch =
        !searchQuery ||
        emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (emp.job_title && emp.job_title.toLowerCase().includes(searchQuery.toLowerCase()));

      let matchDept = true;
      if (deptFilter !== 'all') {
        const empDeptId = Array.isArray(emp.department_id) ? emp.department_id[0] : emp.department_id;
        matchDept = Number(empDeptId) === Number(deptFilter);
      }

      return matchSearch && matchDept;
    });
  }, [currentEmployees, searchQuery, deptFilter]);

  // Strictly enforce once-per-quarter company policy: if ANY review exists for this Quarter + Year, lock re-running PMS
  const isQuarterAlreadyRun = dispatchedMap.size > 0;

  // Selectable employees (only when quarter has not been run yet)
  const selectableFilteredEmployees = useMemo(() => {
    if (isQuarterAlreadyRun) return [];
    return filteredEmployees.filter((emp) => !dispatchedMap.has(Number(emp.id)));
  }, [filteredEmployees, dispatchedMap, isQuarterAlreadyRun]);

  if (!isOpen) return null;

  // Toggle individual employee selection with once-per-quarter enforcement
  const toggleSelectEmp = (id) => {
    if (dispatchedMap.has(Number(id))) {
      toast.error(
        `This employee already has a PMS review for Q${quarterName} ${selectedYear}. A review can only be run once in a quarter.`
      );
      return;
    }
    setSelectedEmpIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Select all / Deselect all only for eligible employees
  const handleSelectAll = () => {
    const selectableIds = selectableFilteredEmployees.map((e) => e.id);
    const allSelected =
      selectableIds.length > 0 && selectableIds.every((id) => selectedEmpIds.includes(id));

    if (allSelected) {
      // Deselect all
      setSelectedEmpIds([]);
    } else {
      // Select all eligible
      setSelectedEmpIds(selectableIds);
    }
  };

  // Dispatch to Selected Employees (Strictly once per quarter)
  const handleDispatch = async (e) => {
    e.preventDefault();

    if (isQuarterAlreadyRun) {
      toast.error(
        `PMS has already been run for Q${quarterName} ${selectedYear}. Strictly allowed only once per quarter.`
      );
      return;
    }

    // Validate once-per-quarter constraint
    const eligibleSelected = selectedEmpIds.filter((id) => !dispatchedMap.has(Number(id)));

    if (eligibleSelected.length === 0) {
      toast.error(
        `Please select at least one eligible employee. PMS reviews can only run once per quarter.`
      );
      return;
    }

    setIsSubmitting(true);
    const today = new Date().toISOString().split('T')[0];

    try {
      // Fetch fresh parent_id from Odoo hr.employee so manager_id on quarterly.review is always up to date
      let freshParentMap = new Map();
      try {
        const freshEmps = await callOdooKw('hr.employee', 'search_read', [[]], {
          fields: ['id', 'parent_id'],
        });
        if (Array.isArray(freshEmps)) {
          freshEmps.forEach((fe) => {
            const pid = Array.isArray(fe.parent_id) ? fe.parent_id[0] : fe.parent_id;
            if (pid) freshParentMap.set(Number(fe.id), Number(pid));
          });
        }
      } catch {
        // fallback to props
      }

      const localEmployees = getAllEmployees();
      let createdCount = 0;
      let failedCount = 0;
      for (const empId of eligibleSelected) {
        const emp = currentEmployees.find((e) => e.id === empId);
        if (!emp) continue;

        const localEmp = localEmployees.find(
          (l) => String(l.employee_id) === String(emp.id) || String(l.id) === String(emp.id)
        );
        const isDirectToHr = ['team_lead', 'project_manager'].includes(localEmp?.role);
        const deptId = Array.isArray(emp.department_id) ? emp.department_id[0] : emp.department_id;
        const resolvedMgrId =
          freshParentMap.get(Number(emp.id)) ||
          (emp.parent_id
            ? (Array.isArray(emp.parent_id) ? emp.parent_id[0] : emp.parent_id)
            : localEmp?.managerId);
        const validOdooMgrId =
          resolvedMgrId && currentEmployees.some((ce) => Number(ce.id) === Number(resolvedMgrId))
            ? Number(resolvedMgrId)
            : null;
        const managerIds = !isDirectToHr && validOdooMgrId ? [validOdooMgrId] : [];

        // Create quarterly.review record in Odoo
        const basePayload = {
          name: emp.id,
          department: deptId || false,
          designation: emp.job_title || 'Software Engineer',
          location: emp.work_location || 'Ahmedabad (WFO)',
          create_quarter_date: today,
          quarter_name: quarterName,
          quarter_start_date: startDate,
          quarter_end_date: endDate,
          state: 'draft',
        };
        let newReviewId = null;
        try {
          try {
            newReviewId = await callOdooKw('quarterly.review', 'create', [
              managerIds.length > 0 ? { ...basePayload, manager_id: [[6, 0, managerIds]] } : basePayload,
            ]);
          } catch (createErr) {
            console.warn('Retrying quarterly.review create without manager_id:', createErr);
            newReviewId = await callOdooKw('quarterly.review', 'create', [basePayload]);
          }

          // If sendImmediately is checked, transition from draft directly to sent
          if (sendImmediately && newReviewId) {
            try {
              await callOdooKw('quarterly.review', 'send_employee', [[newReviewId]]);
            } catch (sendErr) {
              console.warn('send_employee fallback write:', sendErr);
              await callOdooKw('quarterly.review', 'write', [
                [newReviewId],
                { state: 'sent', mail_send_date: today },
              ]);
            }
          }
        } catch (empErr) {
          console.warn(`Skipping Odoo create for ${emp.name} (${emp.id}):`, empErr);
          failedCount++;
        }

        const finalState = sendImmediately ? 'sent' : 'draft';
        // Persist in quarterly PMS archive immediately
        upsertStoredPmsReview({
          id: newReviewId || Date.now() + createdCount,
          name: [emp.id, emp.name],
          designation: emp.job_title || 'Software Engineer',
          department: emp.department_id || (emp.department ? [0, emp.department] : [0, 'Technology']),
          location: emp.work_location || 'Ahmedabad (WFO)',
          quarter_name: quarterName,
          quarter_start_date: startDate,
          quarter_end_date: endDate,
          create_quarter_date: today,
          mail_send_date: sendImmediately ? today : false,
          state: finalState,
        });
        createdCount++;
      }

      if (createdCount > 0) {
        toast.success(
          sendImmediately
            ? `Quarterly Review (Q${quarterName} ${selectedYear}) dispatched to ${createdCount} employees!`
            : `Created ${createdCount} draft Quarterly Reviews (Q${quarterName} ${selectedYear})!`
        );
        if (failedCount > 0) {
          toast(`${failedCount} local-only employee(s) saved in portal archive.`, { icon: 'ℹ️' });
        }

        // Broadcast company-wide PMS notification to all employees
        createNotification({
          title: `Q${quarterName} ${selectedYear} Performance Review Dispatched`,
          message: `HR has dispatched the Q${quarterName} ${selectedYear} Performance Appraisal review cycle. Complete and submit your self-appraisal before ${endDate}.`,
          type: 'pms',
          targetRole: 'all',
          actionUrl: '/performance',
        });
      }

      onClose();
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error('Failed to dispatch PMS reviews:', err);
      toast.error(err?.data?.message || err?.message || 'Failed to dispatch reviews in Odoo');
    } finally {
      setIsSubmitting(false);
    }
  };

  const quarterOptions = [
    { value: '1', label: '1st Quarter (Q1)' },
    { value: '2', label: '2nd Quarter (Q2)' },
    { value: '3', label: '3rd Quarter (Q3)' },
    { value: '4', label: '4th Quarter (Q4)' },
  ];

  const getQuarterDates = (year, q) => {
    switch (q) {
      case '1':
        return [`${year}-01-01`, `${year}-03-31`];
      case '2':
        return [`${year}-04-01`, `${year}-06-30`];
      case '3':
        return [`${year}-07-01`, `${year}-09-30`];
      case '4':
      default:
        return [`${year}-10-01`, `${year}-12-31`];
    }
  };

  const handleYearChange = (yr) => {
    setSelectedYear(yr);
    const [start, end] = getQuarterDates(yr, quarterName);
    setStartDate(start);
    setEndDate(end);
    setSelectedEmpIds([]);
  };

  const handleQuarterChange = (qVal) => {
    setQuarterName(qVal);
    const [start, end] = getQuarterDates(selectedYear, qVal);
    setStartDate(start);
    setEndDate(end);
    setSelectedEmpIds([]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full my-6 flex flex-col max-h-[92vh] overflow-hidden text-slate-900 font-sans">
        {/* Modal Header (#FDF1E6 main component color) */}
        <div className="bg-[#FDF1E6] text-slate-900 border-b border-[#F5D5B8] p-5 sm:p-6 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white border border-orange-200 flex items-center justify-center text-[#F28C28] font-bold shadow-2xs shrink-0">
              <Award size={22} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                New PMS Review Cycle
              </h3>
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

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Review Quarter & Period Card */}
          <div className="bg-[#FDF1E6]/55 p-4.5 rounded-2xl border border-[#F5D5B8] space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Calendar size={14} className="text-slate-700" />
                <span>Review Period: Quarter &amp; Year</span>
              </h4>

              {/* Year Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">
                  Year:
                </span>
                {['2025', '2026', '2027'].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => handleYearChange(yr)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      selectedYear === yr
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            {/* Quarter Selector Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {quarterOptions.map((q) => (
                <button
                  key={q.value}
                  type="button"
                  onClick={() => handleQuarterChange(q.value)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    quarterName === q.value
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>

            {/* Date Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Quarter Start Date:
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Quarter End Date:
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-hidden"
                />
              </div>
            </div>

            {isQuarterAlreadyRun && (
              <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-900 text-xs font-semibold flex items-center justify-between gap-3">
                <span className="font-bold text-slate-950">
                  Q{quarterName} {selectedYear} PMS already run ({dispatchedMap.size} sent)
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-white text-slate-800 border border-slate-200 shrink-0">
                  Locked
                </span>
              </div>
            )}
          </div>

          <form onSubmit={handleDispatch} className="space-y-4">
            {/* Employee Selection Controls */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Users size={14} className="text-slate-700" />
                    <span>Select Target Employees ({selectedEmpIds.length} Selected)</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {selectableFilteredEmployees.length} eligible for Q{quarterName} {selectedYear} &bull; {dispatchedMap.size} already running cycle
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSelectAll}
                  disabled={selectableFilteredEmployees.length === 0}
                  className="text-xs font-bold text-slate-900 hover:text-orange-600 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  {selectableFilteredEmployees.length > 0 &&
                  selectableFilteredEmployees.every((e) => selectedEmpIds.includes(e.id)) ? (
                    <>
                      <CheckSquare size={13} className="text-slate-900" />
                      <span>Deselect All Eligible</span>
                    </>
                  ) : (
                    <>
                      <Square size={13} className="text-slate-400" />
                      <span>Select All Eligible ({selectableFilteredEmployees.length})</span>
                    </>
                  )}
                </button>
              </div>

              {/* Filter & Search Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search employees by name or title..."
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#E2E8F0] focus:outline-hidden"
                  />
                </div>

                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-[#E2E8F0] focus:outline-hidden"
                >
                  <option value="all">All Departments ({departments.length})</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Employee Multi-Select List */}
              <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100 bg-white shadow-2xs">
                {filteredEmployees.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    No employees match your search filter
                  </div>
                ) : (
                  filteredEmployees.map((emp) => {
                    const isDispatched = dispatchedMap.has(Number(emp.id));
                    const isChecked = selectedEmpIds.includes(emp.id);
                    const dept = Array.isArray(emp.department_id) ? emp.department_id[1] : 'Staff';

                    return (
                      <div
                        key={emp.id}
                        onClick={() => toggleSelectEmp(emp.id)}
                        className={`p-3 flex items-center justify-between gap-3 transition-colors ${
                          isDispatched
                            ? 'bg-slate-50/80 opacity-70 cursor-not-allowed'
                            : isChecked
                            ? 'bg-[#F8FAFC] cursor-pointer'
                            : 'hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                              isDispatched
                                ? 'bg-orange-100 border-orange-400 text-orange-700'
                                : isChecked
                                ? 'bg-slate-900 border-slate-900 text-white font-bold'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {isDispatched ? (
                              <CheckCircle2 size={11} className="text-orange-700" />
                            ) : (
                              isChecked && <Check size={11} strokeWidth={3} />
                            )}
                          </div>

                          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center shrink-0">
                            {emp.name.slice(0, 2).toUpperCase()}
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <h5 className="text-xs font-bold text-slate-900">{emp.name}</h5>
                              {isDispatched && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#FBD9BB] text-orange-900 border border-[#A9DFBF]">
                                  Active in Q{quarterName} {selectedYear}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 font-medium">
                              {emp.job_title || 'Software Engineer'} • {dept}
                            </p>
                          </div>
                        </div>

                        <span className="text-[10px] font-mono text-slate-400">
                          #EMP-{String(emp.id).padStart(3, '0')}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Delivery Option Selection (Direct Send vs Draft) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div
                onClick={() => setSendImmediately(true)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-1.5 ${
                  sendImmediately
                    ? 'bg-[#F8D4B5]/40 border-slate-300 shadow-xs'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        sendImmediately ? 'border-slate-900 bg-slate-900' : 'border-slate-400 bg-white'
                      }`}
                    >
                      {sendImmediately && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                    <span className="text-xs font-bold text-slate-900">Send Directly to Employees</span>
                  </div>
                  <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-[#FBD9BB] text-orange-900 border border-[#FFAD66]">
                    Direct
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug pl-6">
                  Dispatches immediately (Status: <em>Sent to Employee</em>) so employees can begin their self-evaluation right away.
                </p>
              </div>

              <div
                onClick={() => setSendImmediately(false)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-1.5 ${
                  !sendImmediately
                    ? 'bg-[#F8D4B5]/40 border-slate-300 shadow-xs'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        !sendImmediately ? 'border-slate-900 bg-slate-900' : 'border-slate-400 bg-white'
                      }`}
                    >
                      {!sendImmediately && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                    <span className="text-xs font-bold text-slate-900">Save as Draft</span>
                  </div>
                  <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-300">
                    Draft
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug pl-6">
                  Creates reviews in Draft status without dispatching to employees yet.
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isQuarterAlreadyRun || selectedEmpIds.length === 0}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {sendImmediately ? <Send size={14} /> : <FileText size={14} />}
                <span>
                  {isSubmitting
                    ? 'Processing in Odoo...'
                    : sendImmediately
                    ? `Send PMS to ${selectedEmpIds.length} Selected Staff`
                    : `Create ${selectedEmpIds.length} Draft Reviews`}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
