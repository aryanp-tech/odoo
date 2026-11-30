// src/components/employee/LeavesCalendarView.jsx
// Interactive Monthly Time Off & Company Permanent Holidays Calendar
// Features: Dynamic Company Holidays (Diwali, Dussehra, New Year, etc.), Dark Weekend/Holiday Highlighting, Approved vs Pending Leave Shades

import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Sparkles,
  Info,
  Award,
  X,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { getCompanyHolidays } from '../../services/employeeService';

function getIsoWeekNumber(dateObj) {
  const d = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

export default function LeavesCalendarView({ leaves = [], onRequestLeave }) {
  // Calendar current view date (defaults to current month/year)
  const [currentDate, setCurrentDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayEvents, setSelectedDayEvents] = useState(null); // { dateLabel, dateStr, events: [...] }

  // Filter toggles matching right panel
  const [filters, setFilters] = useState({
    wfh: true,
    casual: true,
    sick: true,
    holiday: true,
  });

  const toggleFilter = (key) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // 1. Dynamic Company Permanent Holidays from HR Service
  const [companyHolidays, setCompanyHolidays] = useState(() =>
    getCompanyHolidays(currentDate.getFullYear().toString())
  );

  useEffect(() => {
    const yr = currentDate.getFullYear().toString();
    setCompanyHolidays(getCompanyHolidays(yr));

    const handleHolidaysUpdate = () => {
      setCompanyHolidays(getCompanyHolidays(yr));
    };

    window.addEventListener('company_holidays_updated', handleHolidaysUpdate);
    return () => window.removeEventListener('company_holidays_updated', handleHolidaysUpdate);
  }, [currentDate]);

  // Helper to expand date ranges if leaves span multiple days
  const expandDates = (startDateStr, endDateStr) => {
    if (!startDateStr) return [];
    if (!endDateStr || endDateStr === startDateStr) return [startDateStr];
    try {
      const dates = [];
      let cur = new Date(startDateStr);
      const end = new Date(endDateStr);
      let safetyCount = 0;
      while (cur <= end && safetyCount < 31) {
        dates.push(cur.toISOString().split('T')[0]);
        cur.setDate(cur.getDate() + 1);
        safetyCount++;
      }
      return dates.length > 0 ? dates : [startDateStr];
    } catch {
      return [startDateStr];
    }
  };

  // 2. Combine live Odoo employee leaves + HR Permanent Corporate Holidays
  const allEvents = useMemo(() => {
    const events = [];

    // A. Employee Leaves (Casual, Sick, WFH)
    if (Array.isArray(leaves) && leaves.length > 0) {
      leaves.forEach((lv) => {
        const rawStart = lv.rawDateFrom || (lv.dateRange ? lv.dateRange.split(' - ')[0] : '');
        const rawEnd = lv.rawDateTo || (lv.dateRange ? lv.dateRange.split(' - ')[1] : '') || rawStart;
        const allLeaveDates = expandDates(rawStart, rawEnd);

        const isSick = (lv.type || '').toLowerCase().includes('sick');
        const isWfh = (lv.type || '').toLowerCase().includes('wfh') || (lv.type || '').toLowerCase().includes('remote');
        const leaveTypeKey = isSick ? 'sick' : isWfh ? 'wfh' : 'casual';

        // Check approval status
        const isApproved =
          lv.status === 'Approved' ||
          lv.state === 'validate' ||
          lv.state === 'validate1';

        // Dark saturated color when approved, soft light pastel shade when pending
        let tagBg = '';
        let textColor = '';
        let borderColor = '';

        if (isApproved) {
          // DARK SHADE for approved leaves
          if (isSick) {
            tagBg = 'bg-slate-700 text-white font-bold shadow-xs';
            textColor = 'text-white';
            borderColor = 'border-slate-900';
          } else if (isWfh) {
            tagBg = 'bg-slate-800 text-white font-bold shadow-xs';
            textColor = 'text-white';
            borderColor = 'border-slate-900';
          } else {
            tagBg = 'bg-orange-600 text-white font-bold shadow-xs';
            textColor = 'text-white';
            borderColor = 'border-orange-800';
          }
        } else {
          // LIGHT SHADE for pending leaves
          if (isSick) {
            tagBg = 'bg-slate-100 text-slate-900 border border-dashed border-slate-300 font-medium';
            textColor = 'text-slate-900';
            borderColor = 'border-slate-300';
          } else if (isWfh) {
            tagBg = 'bg-orange-50 text-orange-800 border border-dashed border-orange-400 font-medium';
            textColor = 'text-orange-800';
            borderColor = 'border-orange-400';
          } else {
            tagBg = 'bg-orange-50 text-orange-900 border border-dashed border-orange-400 font-medium';
            textColor = 'text-orange-900';
            borderColor = 'border-orange-400';
          }
        }

        allLeaveDates.forEach((dStr, idx) => {
          const dt = new Date(dStr);
          events.push({
            id: `evt-${lv.id}-${idx}`,
            dateStr: dStr,
            dayNumber: isNaN(dt.getDate()) ? 1 : dt.getDate(),
            type: leaveTypeKey,
            title: lv.title || lv.type || 'Time Off',
            fullTitle: lv.title || `${lv.type} (${isApproved ? 'Approved' : 'Pending'})`,
            duration: `${lv.days || 1} day(s)`,
            tagBg,
            textColor,
            borderColor,
            isApproved,
            status: isApproved ? 'Approved' : 'Pending Approval',
            managerApproval: { name: 'Operations Lead', status: isApproved ? 'Approved' : 'Pending' },
            hrApproval: { name: 'HR Administrator', status: isApproved ? 'Approved' : 'Pending' },
            notes: lv.title || 'Live Odoo Leave Record',
          });
        });
      });
    }

    // B. Corporate Permanent Holidays (Diwali, Dussehra, New Year, Republic Day, etc.)
    if (Array.isArray(companyHolidays) && companyHolidays.length > 0) {
      companyHolidays.forEach((hol) => {
        const dt = new Date(hol.date);
        events.push({
          id: `hol-${hol.id}`,
          dateStr: hol.date,
          dayNumber: isNaN(dt.getDate()) ? 1 : dt.getDate(),
          type: 'holiday',
          title: hol.name,
          fullTitle: `${hol.name} (${hol.category || 'Company Permanent Leave'})`,
          duration: 'Full Day Corporate Holiday',
          tagBg: 'bg-orange-800 text-white font-black shadow-xs',
          textColor: 'text-white',
          borderColor: 'border-orange-900',
          isApproved: true,
          isHoliday: true,
          status: 'Permanent Holiday',
          managerApproval: { name: 'Corporate Management', status: 'Gazetted Holiday' },
          hrApproval: { name: 'HR Operations', status: 'Gazetted Holiday' },
          notes: hol.description || 'Mandatory Corporate Permanent Leave',
        });
      });
    }

    return events;
  }, [leaves, companyHolidays]);

  // Filtered events based on checkboxes
  const visibleEvents = allEvents.filter((evt) => filters[evt.type]);

  // Navigate months
  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));
  };

  // Month metadata
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const todayObj = new Date();

  // Compute calendar days
  const firstDayIndex = new Date(year, month, 1).getDay(); // Sunday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Build grid of 6 weeks x 7 days = 42 cells
  const calendarCells = [];
  let dayCounter = 1;
  let nextMonthCounter = 1;

  for (let i = 0; i < 42; i++) {
    if (i < firstDayIndex) {
      const prevDate = daysInPrevMonth - firstDayIndex + i + 1;
      const prevMonthNum = month === 0 ? 12 : month;
      const prevYear = month === 0 ? year - 1 : year;
      calendarCells.push({
        day: prevDate,
        isCurrentMonth: false,
        dateObj: new Date(prevYear, prevMonthNum - 1, prevDate),
        dateStr: `${prevYear}-${String(prevMonthNum).padStart(2, '0')}-${String(prevDate).padStart(2, '0')}`,
      });
    } else if (dayCounter <= daysInMonth) {
      calendarCells.push({
        day: dayCounter,
        isCurrentMonth: true,
        isToday:
          dayCounter === todayObj.getDate() &&
          month === todayObj.getMonth() &&
          year === todayObj.getFullYear(),
        dateObj: new Date(year, month, dayCounter),
        dateStr: `${year}-${String(month + 1).padStart(2, '0')}-${String(dayCounter).padStart(2, '0')}`,
      });
      dayCounter++;
    } else {
      const nextMonthNum = month + 2 > 12 ? 1 : month + 2;
      const nextYear = month + 2 > 12 ? year + 1 : year;
      calendarCells.push({
        day: nextMonthCounter,
        isCurrentMonth: false,
        dateObj: new Date(nextYear, nextMonthNum - 1, nextMonthCounter),
        dateStr: `${nextYear}-${String(nextMonthNum).padStart(2, '0')}-${String(nextMonthCounter).padStart(2, '0')}`,
      });
      nextMonthCounter++;
    }
  }

  // Group into 6 weeks with real ISO week numbers
  const weeks = [];
  for (let w = 0; w < 6; w++) {
    const slice = calendarCells.slice(w * 7, (w + 1) * 7);
    weeks.push({
      weekNum: getIsoWeekNumber(slice[0].dateObj),
      days: slice,
    });
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
      {/* 1. Calendar Header Bar */}
      <div className="p-3.5 sm:p-4 border-b border-slate-200/80 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-800 flex items-center justify-center font-bold shadow-2xs border border-orange-300">
            <CalendarIcon size={17} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>{monthName}</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-900 border border-orange-300">
                {companyHolidays.length} Yearly Holidays Active
              </span>
            </h2>
            <p className="text-[11px] text-slate-600">
              Company Permanent Leaves &amp; Employee Time Off Schedule
            </p>
          </div>
        </div>

        {/* Navigation & Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <div className="flex items-center rounded-xl border border-slate-300 bg-white shadow-2xs overflow-hidden">
            <button
              type="button"
              onClick={handlePrevMonth}
              title="Previous Month"
              className="p-1.5 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer border-r border-slate-200"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="px-3 py-1 text-xs font-bold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Current Month
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              title="Next Month"
              className="p-1.5 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer border-l border-slate-200"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={onRequestLeave}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 transition-colors cursor-pointer shadow-xs"
          >
            + Request Time Off
          </button>
        </div>
      </div>

      {/* 2. Visual Color Legend Ribbon */}
      <div className="bg-[#FFF7ED] border-b border-[#FED7AA] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-800 flex items-center gap-1.5 text-[11px]">
          <Info size={13} className="text-orange-700" />
          <span>Calendar Legend:</span>
        </span>

        <div className="flex items-center gap-3 flex-wrap text-[11px]">
          {/* Main Working Days: Light shade */}
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-white border border-slate-300 inline-block shadow-2xs"></span>
            <span className="font-semibold text-slate-700">Working Days (Mon–Fri) <span className="text-[10px] text-slate-500">[Light Shade]</span></span>
          </div>

          {/* Weekend Days: Dark shade */}
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-slate-300 border border-slate-400 inline-block shadow-2xs"></span>
            <span className="font-bold text-slate-900">Weekends (Sat &amp; Sun) <span className="text-[10px] text-slate-700">[Darker Shade]</span></span>
          </div>

          {/* Company Permanent Leaves: Dark festive shade */}
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-orange-700 border border-orange-900 inline-block shadow-2xs"></span>
            <span className="font-bold text-orange-900">Company Holidays <span className="text-[10px] text-orange-800">[Dark Festive]</span></span>
          </div>

          {/* Approved Leave: Dark solid color */}
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-orange-600 border border-orange-800 inline-block shadow-2xs"></span>
            <span className="font-bold text-orange-900">Approved Leave <span className="text-[10px] text-orange-800">[Dark Solid]</span></span>
          </div>

          {/* Pending Leave: Soft light pastel */}
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-orange-100 border border-dashed border-orange-400 inline-block"></span>
            <span className="font-semibold text-slate-600">Pending Leave <span className="text-[10px] text-slate-500">[Light Shade]</span></span>
          </div>
        </div>
      </div>

      {/* 3. Main Calendar Body with Right Filter Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[480px]">
        {/* Left: 7-Day Monthly Grid (10 cols on lg) */}
        <div className="lg:col-span-10 border-b lg:border-b-0 lg:border-r border-slate-200/90 overflow-x-auto">
          <div className="min-w-[700px] w-full">
            {/* Weekday Names Header (strict equal minmax(0, 1fr) tracks so long titles never widen a day column) */}
            <div className="grid grid-cols-[36px_repeat(7,minmax(0,1fr))] border-b border-slate-200 text-center text-[11px] font-bold text-slate-700 bg-slate-100/90 py-1.5">
              <div className="text-[9px] font-mono text-slate-400 flex items-center justify-center">
                Wk
              </div>
              <div className="bg-slate-200/90 text-slate-900 font-black py-1 rounded-sm truncate px-1">Sunday</div>
              <div className="py-1 truncate px-1">Monday</div>
              <div className="py-1 truncate px-1">Tuesday</div>
              <div className="py-1 truncate px-1">Wednesday</div>
              <div className="py-1 truncate px-1">Thursday</div>
              <div className="py-1 truncate px-1">Friday</div>
              <div className="bg-slate-200/90 text-slate-900 font-black py-1 rounded-sm truncate px-1">Saturday</div>
            </div>

            {/* Weeks & Days Grid */}
            <div className="divide-y divide-slate-200">
              {weeks.map((week) => (
                <div
                  key={week.weekNum}
                  className="grid grid-cols-[36px_repeat(7,minmax(0,1fr))] min-h-[86px] divide-x divide-slate-200"
                >
                  {/* Week Number Column */}
                  <div className="bg-slate-50/60 text-[10px] font-mono font-bold text-slate-400 flex items-center justify-center border-r border-slate-200 select-none">
                    {week.weekNum}
                  </div>

                  {/* 7 Days in Week */}
                  {week.days.map((cell, idx) => {
                    // Check if day is weekend (0 = Sunday, 6 = Saturday)
                    const isWeekend = idx === 0 || idx === 6;

                    // Find events on this date
                    const dayEvents = cell.isCurrentMonth
                      ? visibleEvents.filter((e) => e.dateStr === cell.dateStr)
                      : [];

                    const hasHoliday = dayEvents.some((e) => e.type === 'holiday');
                    const hasApprovedLeave = dayEvents.some((e) => e.type !== 'holiday' && e.isApproved);

                    // Cell Background styling:
                    // 1. Outside month -> muted
                    // 2. Company Holiday -> Darker festive emerald shade
                    // 3. Weekend (Sat & Sun) -> Darker shaded tone
                    // 4. Regular working day (Mon-Fri) -> Light shade
                    let cellBgClass = '';
                    if (!cell.isCurrentMonth) {
                      cellBgClass = 'bg-slate-100/50 text-slate-400';
                    } else if (hasHoliday) {
                      cellBgClass = 'bg-orange-100 border-2 border-orange-500 shadow-2xs';
                    } else if (isWeekend) {
                      cellBgClass = 'bg-slate-200/80 border-slate-300 shadow-2xs';
                    } else {
                      cellBgClass = 'bg-white hover:bg-slate-50/80';
                    }

                    const openDayPopup = (focusEvent = null) => {
                      if (dayEvents.length === 0) return;
                      const formattedDate = cell.dateObj.toLocaleDateString('en-US', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      });
                      const ordered = focusEvent
                        ? [focusEvent, ...dayEvents.filter((e) => e.id !== focusEvent.id)]
                        : dayEvents;
                      setSelectedDayEvents({
                        dateStr: cell.dateStr,
                        dateLabel: formattedDate,
                        events: ordered,
                      });
                    };

                    return (
                      <div
                        key={idx}
                        onClick={() => openDayPopup()}
                        className={`min-w-0 overflow-hidden p-1.5 flex flex-col justify-between transition-colors relative ${
                          dayEvents.length > 0 ? 'cursor-pointer' : ''
                        } ${cellBgClass}`}
                      >
                        {/* Day Number Header */}
                        <div className="flex items-center justify-between gap-1 min-w-0">
                          {hasHoliday ? (
                            <span className="text-[9px] font-black uppercase text-orange-900 bg-orange-200 px-1 py-0.2 rounded flex items-center gap-0.5 truncate min-w-0">
                              <Sparkles size={9} className="text-orange-800 shrink-0" />
                              <span className="truncate">Holiday</span>
                            </span>
                          ) : isWeekend && cell.isCurrentMonth ? (
                            <span className="text-[9px] font-bold text-slate-600 uppercase tracking-wider truncate">
                              Weekend
                            </span>
                          ) : (
                            <div />
                          )}

                          {cell.isToday ? (
                            <span className="w-5 h-5 rounded-full bg-orange-600 text-white font-bold text-[11px] flex items-center justify-center shadow-xs shrink-0">
                              {cell.day}
                            </span>
                          ) : (
                            <span
                              className={`text-[11px] px-1 rounded shrink-0 ${
                                !cell.isCurrentMonth
                                  ? 'text-slate-300 font-medium'
                                  : hasHoliday
                                  ? 'text-orange-900 font-black bg-orange-200'
                                  : isWeekend
                                  ? 'text-slate-900 font-black bg-slate-300/70'
                                  : 'text-slate-700 font-semibold'
                              }`}
                            >
                              {cell.day}
                            </span>
                          )}
                        </div>

                        {/* Events Chips inside Day Box (strictly truncated inside fixed column width) */}
                        <div className="space-y-1 my-1 min-w-0 w-full">
                          {dayEvents.map((evt) => {
                            const isHol = evt.type === 'holiday';
                            return (
                              <button
                                key={evt.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDayPopup(evt);
                                }}
                                className={`w-full max-w-full min-w-0 overflow-hidden text-left rounded-md px-1.5 py-1 text-[10px] shadow-2xs hover:brightness-95 transition-all cursor-pointer leading-tight border block ${
                                  isHol
                                    ? 'bg-orange-800 text-white font-black border-orange-900'
                                    : evt.isApproved
                                    ? `${evt.tagBg} font-bold border`
                                    : `${evt.tagBg} font-medium`
                                }`}
                                title={`${evt.title} — Click to view full details`}
                              >
                                <span className="truncate block font-bold w-full">
                                  {evt.title}
                                </span>
                                {isHol ? (
                                  <span className="text-[8.5px] text-orange-200 font-semibold truncate block">
                                    Gazetted Off • Details
                                  </span>
                                ) : (
                                  <span
                                    className={`text-[8px] font-bold uppercase tracking-wider truncate block ${
                                      evt.isApproved ? 'text-white/90' : 'text-slate-700'
                                    }`}
                                  >
                                    {evt.isApproved ? '• Approved' : '• Pending'}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* Bottom alignment spacer */}
                        <div />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Time Off Type Filter Sidebar */}
        <div className="lg:col-span-2 p-4 bg-white space-y-4">
          <div>
            <h3 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider pb-1.5 border-b border-slate-100 flex items-center justify-between">
              <span>Time Off Filters</span>
            </h3>

            {/* Checkbox Filter Options */}
            <div className="space-y-3 mt-3">
              {/* Option 1: Company Permanent Holidays (Emerald - Dark) */}
              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer select-none p-1.5 rounded-lg hover:bg-orange-50 transition-colors">
                <input
                  type="checkbox"
                  checked={filters.holiday}
                  onChange={() => toggleFilter('holiday')}
                  className="w-4 h-4 rounded text-orange-700 focus:ring-orange-500 border-slate-300 cursor-pointer"
                />
                <span className="w-2.5 h-2.5 rounded-full bg-orange-700 shrink-0"></span>
                <span className="text-[11px]">
                  Company Holidays ({companyHolidays.length})
                </span>
              </label>

              {/* Option 2: Work From Home (Orange) */}
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none p-1.5 rounded-lg hover:bg-orange-50 transition-colors">
                <input
                  type="checkbox"
                  checked={filters.wfh}
                  onChange={() => toggleFilter('wfh')}
                  className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer"
                />
                <span className="w-2.5 h-2.5 rounded-full bg-orange-600 shrink-0"></span>
                <span className="text-[11px]">Work From Home</span>
              </label>

              {/* Option 3: Casual Leave (Amber) */}
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none p-1.5 rounded-lg hover:bg-orange-50 transition-colors">
                <input
                  type="checkbox"
                  checked={filters.casual}
                  onChange={() => toggleFilter('casual')}
                  className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer"
                />
                <span className="w-2.5 h-2.5 rounded-full bg-orange-600 shrink-0"></span>
                <span className="text-[11px]">Casual Leave 2026</span>
              </label>

              {/* Option 4: Sick Leave (Rose) */}
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none p-1.5 rounded-lg hover:bg-orange-50 transition-colors">
                <input
                  type="checkbox"
                  checked={filters.sick}
                  onChange={() => toggleFilter('sick')}
                  className="w-4 h-4 rounded text-slate-600 focus:ring-slate-500 border-slate-300 cursor-pointer"
                />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-600 shrink-0"></span>
                <span className="text-[11px]">Sick Leave 2026</span>
              </label>
            </div>
          </div>

          {/* Quick Info Box */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <Award size={14} className="text-orange-700" />
              <span>HR Leave Policy</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Approved requests &amp; permanent company holidays are rendered in solid dark colors. Pending submissions appear in soft light pastel tints until approved by HR.
            </p>
          </div>
        </div>
      </div>

      {/* 4. Event Detail Pop-up Modal (Shows full holiday/leave details on click) */}
      {selectedDayEvents && (
        <div
          onClick={() => setSelectedDayEvents(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-[#FFF7ED] via-white to-white border-b border-orange-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-orange-700 flex items-center justify-center shrink-0 shadow-2xs">
                  <CalendarIcon size={17} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Schedule Details
                  </div>
                  <h4 className="text-sm font-black text-slate-900 truncate">
                    {selectedDayEvents.dateLabel}
                  </h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDayEvents(null)}
                aria-label="Close popup"
                className="w-8 h-8 rounded-xl bg-white/80 hover:bg-white text-slate-600 hover:text-slate-900 border border-slate-200 flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X size={15} />
              </button>
            </div>

            {/* Events List */}
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {selectedDayEvents.events.map((evt) => (
                <div
                  key={evt.id}
                  className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/90 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                          evt.type === 'holiday'
                            ? 'bg-orange-100 text-orange-900 border-orange-300'
                            : evt.type === 'wfh'
                            ? 'bg-orange-100 text-orange-800 border-orange-300'
                            : evt.type === 'sick'
                            ? 'bg-slate-100 text-slate-900 border-slate-300'
                            : 'bg-orange-100 text-orange-900 border-orange-300'
                        }`}
                      >
                        {evt.type === 'holiday'
                          ? 'Corporate Permanent Holiday'
                          : evt.type === 'wfh'
                          ? 'Work From Home'
                          : evt.type === 'sick'
                          ? 'Sick Leave'
                          : 'Casual / Paid Leave'}
                      </span>
                      <h5 className="text-sm font-black text-slate-900 leading-snug break-words">
                        {evt.fullTitle || evt.title}
                      </h5>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${
                        evt.type === 'holiday' || evt.isApproved
                          ? 'bg-orange-700 text-white border-orange-800'
                          : 'bg-orange-100 text-orange-900 border-orange-300'
                      }`}
                    >
                      {evt.status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs pt-2 border-t border-slate-200/70">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 font-medium flex items-center gap-1">
                        <Clock size={12} /> Duration:
                      </span>
                      <span className="font-bold text-slate-800">{evt.duration}</span>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-slate-500 font-medium shrink-0 flex items-center gap-1">
                        <CheckCircle2 size={12} /> Details:
                      </span>
                      <span className="font-medium text-slate-700 text-right break-words">
                        {evt.notes}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200/80 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDayEvents(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
