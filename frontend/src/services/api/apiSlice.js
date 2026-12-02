// src/services/api/apiSlice.js
// Live Odoo 14 JSON-RPC integration for Aryan Patel ESS Dashboard

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { ODOO_CONFIG, ENTERPRISE_USERS, getStoredSession, saveSession, clearSession } from '../authService';

async function safeParseJson(res) {
  const text = await res.text();
  if (!text || !text.trim()) {
    throw new Error(`Empty response from Odoo (HTTP ${res.status})`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON response from Odoo (HTTP ${res.status})`);
  }
}

// Re-authenticate session with Odoo backend
export async function reauthenticateOdoo() {
  const session = getStoredSession();
  let reauth = null;
  try {
    const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('latitude_odoo_reauth') : null;
    if (raw) reauth = JSON.parse(raw);
  } catch {
    reauth = null;
  }

  const matchedPreset = ENTERPRISE_USERS.find(
    (u) =>
      (session?.email && u.email.toLowerCase() === String(session.email).toLowerCase()) ||
      (session?.username && u.username.toLowerCase() === String(session.username).toLowerCase())
  );

  const login = reauth?.login || session?.rawLogin || session?.email || session?.username || ODOO_CONFIG.login;
  const password =
    reauth?.password ||
    session?.rawPassword ||
    session?.defaultPassword ||
    matchedPreset?.defaultPassword ||
    ODOO_CONFIG.password;

  try {
    const tryAuth = async (authLogin, authPassword) => {
      if (!authLogin || !authPassword) return false;
      const res = await fetch('/web/session/authenticate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          jsonrpc: '2.0',
          params: {
            db: ODOO_CONFIG.db || 'aryanodoo',
            login: authLogin,
            password: authPassword,
          },
        }),
      });
      const json = await safeParseJson(res);
      return Boolean(json.result && json.result.uid);
    };

    if (await tryAuth(login, password)) return true;
    // Fallback to service Odoo credentials if local/registry user has no matching Odoo res.users password
    if (login !== ODOO_CONFIG.login && (await tryAuth(ODOO_CONFIG.login, ODOO_CONFIG.password))) {
      return true;
    }
    return false;
  } catch (e) {
    console.warn('Odoo auto re-authentication attempt failed:', e);
    return false;
  }
}

// Authenticate session with Odoo backend only if active session exists
async function ensureAuthenticated() {
  const session = getStoredSession();
  if (session && session.isAuthenticated) {
    return true;
  }
  return false;
}

// Call Odoo ORM method via JSON-RPC /web/dataset/call_kw with self-healing retry on session expiration
export async function callOdooKw(model, method, args = [], kwargs = {}, retry = true) {
  try {
    const res = await fetch('/web/dataset/call_kw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        jsonrpc: '2.0',
        params: {
          model,
          method,
          args,
          kwargs,
        },
      }),
    });
    const data = await safeParseJson(res);

    // Detect session expiration and auto-reauthenticate
    if (data.error && (data.error.code === 100 || String(data.error.message || '').includes('Session Expired')) && retry) {
      console.warn(`[${model}.${method}] Odoo session expired. Auto re-authenticating...`);
      const authed = await reauthenticateOdoo();
      if (authed) {
        return callOdooKw(model, method, args, kwargs, false);
      }
    }

    if (data.error) {
      console.error(`Odoo Error [${model}.${method}]:`, data.error);
      throw new Error(data.error.data?.message || data.error.message || 'Odoo RPC Error');
    }
    return data.result;
  } catch (err) {
    if (retry && (
      String(err.message || '').includes('Session Expired') ||
      String(err.message || '').includes('NetworkError') ||
      String(err.message || '').includes('Empty response from Odoo')
    )) {
      const authed = await reauthenticateOdoo();
      if (authed) {
        return callOdooKw(model, method, args, kwargs, false);
      }
    }
    console.error(`Odoo call failed [${model}.${method}]:`, err);
    throw err;
  }
}

// Fetch hr.attendance via search + read (bypasses Odoo custom search_read date/filter overrides)
export async function fetchHrAttendances(
  domain = [],
  fields = ['id', 'employee_id', 'department_id', 'check_in', 'check_out', 'worked_hours', 'is_leave', 'is_auto_absent'],
  { order = 'check_in desc', limit = 1000, excludeAutoAbsent = true } = {}
) {
  const ids = await callOdooKw('hr.attendance', 'search', [domain], { order, limit });
  if (!Array.isArray(ids) || ids.length === 0) return [];
  const records = await callOdooKw('hr.attendance', 'read', [ids, fields], {});
  const list = Array.isArray(records) ? records : [];
  return excludeAutoAbsent ? list.filter((a) => !a.is_auto_absent && !a.is_leave) : list;
}

function formatTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr.replace(' ', 'T') + 'Z');
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatDuration(hoursFloat) {
  if (!hoursFloat) return '0h 00m';
  const hours = Math.floor(hoursFloat);
  const minutes = Math.round((hoursFloat - hours) * 60);
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

const BREAK_STORAGE_KEY = 'latitude_break_state';

export function getStoredBreakState() {
  try {
    const raw = localStorage.getItem(BREAK_STORAGE_KEY);
    if (!raw) return { onBreak: false, breakStartTime: null, accumulatedBreakSeconds: 0 };
    return JSON.parse(raw);
  } catch {
    return { onBreak: false, breakStartTime: null, accumulatedBreakSeconds: 0 };
  }
}

export function saveBreakState(state) {
  try {
    localStorage.setItem(BREAK_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save break state:', e);
  }
}

export function clearBreakState() {
  try {
    localStorage.removeItem(BREAK_STORAGE_KEY);
  } catch {}
}

let _verifiedEmpCache = { key: null, empId: null };

export function resetVerifiedEmployeeCache() {
  _verifiedEmpCache = { key: null, empId: null };
}

export async function getEffectiveEmployeeId(forceRefresh = false) {
  const session = getStoredSession() || {};
  const cacheKey = `${session.id || ''}:${session.employee_id || ''}:${session.email || ''}`;
  if (!forceRefresh && _verifiedEmpCache.empId && _verifiedEmpCache.key === cacheKey) {
    return _verifiedEmpCache.empId;
  }

  let liveUid = session.odooSession?.uid || null;
  try {
    const infoRes = await fetch('/web/session/get_session_info', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ jsonrpc: '2.0', params: {} }),
    });
    if (infoRes.ok) {
      const infoJson = await safeParseJson(infoRes);
      if (infoJson?.result?.uid) {
        liveUid = infoJson.result.uid;
      }
    }
  } catch {
    // ignore session info check failure
  }

  const lookupUid = liveUid || session.id || null;
  let resolvedId = null;

  // 1. Authoritative lookup in Odoo by live res.users uid
  if (lookupUid) {
    try {
      const emps = await callOdooKw('hr.employee', 'search_read', [[['user_id', '=', lookupUid]]], {
        fields: ['id'],
        limit: 1,
      });
      if (Array.isArray(emps) && emps.length > 0) {
        resolvedId = emps[0].id;
      }
    } catch (e) {
      console.warn('Failed to resolve employee by user_id:', e);
    }
  }

  // 2. Fallback lookup in Odoo by work_email
  if (!resolvedId && session.email) {
    try {
      const emps = await callOdooKw('hr.employee', 'search_read', [[['work_email', 'ilike', session.email]]], {
        fields: ['id'],
        limit: 1,
      });
      if (Array.isArray(emps) && emps.length > 0) {
        resolvedId = emps[0].id;
      }
    } catch (e) {
      console.warn('Failed to resolve employee by work_email:', e);
    }
  }

  // 3. Verify any stored session.employee_id actually exists in Odoo (never return deleted IDs like 10)
  if (!resolvedId && session.employee_id) {
    try {
      const existing = await callOdooKw('hr.employee', 'search_read', [[['id', '=', Number(session.employee_id)]]], {
        fields: ['id'],
        limit: 1,
      });
      if (Array.isArray(existing) && existing.length > 0) {
        resolvedId = existing[0].id;
      }
    } catch {
      // ignore invalid stored employee_id
    }
  }

  // 4. Auto-provision hr.employee if user exists in Odoo without an employee link yet
  if (!resolvedId && liveUid && session.name) {
    try {
      const createdId = await callOdooKw('hr.employee', 'create', [
        {
          name: session.name,
          work_email: session.email || '',
          user_id: liveUid,
        },
      ]);
      if (createdId) resolvedId = createdId;
    } catch {
      // user may lack hr.employee create permissions; continue to fallback
    }
  }

  if (resolvedId) {
    const updatedSession = {
      ...session,
      employee_id: resolvedId,
      ...(liveUid
        ? { odooSession: { ...(session.odooSession || {}), uid: liveUid } }
        : {}),
    };
    saveSession(updatedSession);
    _verifiedEmpCache = {
      key: `${updatedSession.id || ''}:${resolvedId}:${updatedSession.email || ''}`,
      empId: resolvedId,
    };
    return resolvedId;
  }

  return session.employee_id || 3;
}

export function countLeaveDaysInMonth(lv, targetYear, targetMonth) {
  const fromStr = (lv.request_date_from || lv.date_from || '').split(' ')[0];
  const toStr = (lv.request_date_to || lv.date_to || fromStr).split(' ')[0];
  const rawDays = Number(lv.number_of_days) || 0;
  const monthNum = String(targetMonth + 1).padStart(2, '0');
  const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const monthStart = `${targetYear}-${monthNum}-01`;
  const monthEnd = `${targetYear}-${monthNum}-${String(daysInMonth).padStart(2, '0')}`;

  if (!fromStr || !toStr) return 0;
  if (toStr < monthStart || fromStr > monthEnd) return 0;
  if (fromStr >= monthStart && toStr <= monthEnd) return rawDays || 1;

  const overlapStart = fromStr > monthStart ? fromStr : monthStart;
  const overlapEnd = toStr < monthEnd ? toStr : monthEnd;
  const startDt = new Date(`${overlapStart}T00:00:00Z`);
  const endDt = new Date(`${overlapEnd}T00:00:00Z`);
  return Math.max(0, Math.round((endDt - startDt) / 86400000) + 1);
}

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/' }),
  tagTypes: ['Dashboard', 'Attendance', 'Leaves', 'Assets', 'Poll', 'Profile'],
  endpoints: (builder) => ({
    getEmployeeDashboard: builder.query({
      queryFn: async () => {
        try {
          await ensureAuthenticated();
          const storedSession = getStoredSession() || {};
          const empId = await getEffectiveEmployeeId();

          // 1. Fetch live Employee record
          let emp = {};
          try {
            const empRecords = await callOdooKw('hr.employee', 'search_read', [[['id', '=', empId]]], {
              fields: ['name', 'job_title', 'department_id', 'work_location', 'attendance_state'],
            });
            emp = empRecords?.[0] || {};
          } catch (e) {
            console.warn('Could not read hr.employee, using stored profile');
          }

          // 2. Fetch Active and Recent Attendances live from hr.attendance (search + read, exclude auto-absent/leave)
          const attendances = await fetchHrAttendances(
            [['employee_id', '=', empId]],
            ['id', 'check_in', 'check_out', 'worked_hours', 'is_leave', 'is_auto_absent'],
            { order: 'check_in desc', limit: 50 }
          );

          const activeAttendance = attendances.find((a) => !a.check_out);
          const isClockedIn = Boolean(activeAttendance);

          let shiftSeconds = 0;
          let clockInTime = '';
          const breakInfo = getStoredBreakState();

          if (!isClockedIn) {
            clearBreakState();
            breakInfo.onBreak = false;
            breakInfo.breakStartTime = null;
            breakInfo.accumulatedBreakSeconds = 0;
          } else if (activeAttendance && activeAttendance.check_in) {
            const checkInDate = new Date(activeAttendance.check_in.replace(' ', 'T') + 'Z');
            clockInTime = formatTime(activeAttendance.check_in);

            const rawElapsed = Math.max(0, Math.floor((Date.now() - checkInDate.getTime()) / 1000));
            let totalBreak = breakInfo.accumulatedBreakSeconds || 0;
            if (breakInfo.onBreak && breakInfo.breakStartTime) {
              const currentBreakDuration = Math.max(0, Math.floor((Date.now() - breakInfo.breakStartTime) / 1000));
              totalBreak += currentBreakDuration;
            }

            shiftSeconds = Math.max(0, rawElapsed - totalBreak);
          } else if (attendances.length > 0 && attendances[0].check_in) {
            clockInTime = formatTime(attendances[0].check_in);
          }

          const nowDate = new Date();
          const dayOfWeek = nowDate.getDay();
          const mondayStart = new Date(nowDate);
          mondayStart.setHours(0, 0, 0, 0);
          mondayStart.setDate(nowDate.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

          const weekAttendances = attendances.filter((att) => {
            if (!att.check_in) return false;
            const cin = new Date(att.check_in.replace(' ', 'T') + 'Z');
            return cin >= mondayStart || !att.check_out;
          });

          let totalWeeklyHours = 0;
          weekAttendances.forEach((att) => {
            const isActiveShift = !att.check_out;
            const worked = isActiveShift
              ? shiftSeconds / 3600
              : (Number(att.worked_hours) || 0);
            totalWeeklyHours += worked;
          });

          const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          const telemetryRows = weekAttendances.slice(0, 7).reverse().map((att) => {
            const cin = new Date(att.check_in.replace(' ', 'T') + 'Z');
            const dayName = daysOfWeek[cin.getDay()];
            const monthName = cin.toLocaleString('en-US', { month: 'short' });
            const dayNum = cin.getDate();
            const isToday = cin.toDateString() === nowDate.toDateString();
            const isActiveShift = !att.check_out;

            const worked = isActiveShift
              ? shiftSeconds / 3600
              : (Number(att.worked_hours) || 0);

            return {
              id: att.id,
              dateLabel: isToday ? `${dayName}, ${monthName} ${dayNum} (Today)` : `${dayName}, ${monthName} ${dayNum}`,
              punchIn: formatTime(att.check_in),
              punchOut: att.check_out ? formatTime(att.check_out) : null,
              netTime: formatDuration(worked),
              statusTag: isActiveShift ? 'Active Shift' : 'Logged',
              isToday,
              isActiveShift,
            };
          });

          // 3. Fetch Leave Allocations live from hr.leave.allocation
          const allocations = await callOdooKw('hr.leave.allocation', 'search_read', [[['employee_id', '=', empId], ['state', '=', 'validate']]], {
            fields: ['name', 'holiday_status_id', 'number_of_days'],
          }) || [];

          let casualAllotted = 0;
          let sickAllotted = 0;
          let wfhAllotted = 0;
          allocations.forEach((alloc) => {
            const name = (alloc.holiday_status_id?.[1] || alloc.name || '').toLowerCase();
            if (name.includes('wfh') || name.includes('work from home') || name.includes('remote')) {
              wfhAllotted += Number(alloc.number_of_days) || 0;
            } else if (name.includes('sick')) {
              sickAllotted += Number(alloc.number_of_days) || 0;
            } else if (name.includes('paid') || name.includes('casual')) {
              casualAllotted += Number(alloc.number_of_days) || 0;
            }
          });

          // Policy baseline fallback: Every employee has 3 Casual, 3 Sick, 6 WFH
          if (casualAllotted === 0) casualAllotted = 3;
          if (sickAllotted === 0) sickAllotted = 3;
          if (wfhAllotted === 0) wfhAllotted = 6;

          // 4. Fetch Submitted Leaves live from hr.leave
          const leaves = await callOdooKw('hr.leave', 'search_read', [[['employee_id', '=', empId]]], {
            fields: ['id', 'name', 'holiday_status_id', 'request_date_from', 'request_date_to', 'number_of_days', 'state'],
            order: 'create_date desc',
            limit: 100,
          }) || [];

          const curNow = new Date();
          const curYear = curNow.getFullYear();
          const curMonth = curNow.getMonth();
          const monthLabel = curNow.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

          let casualTaken = 0;
          let sickTaken = 0;
          let wfhTaken = 0;
          let monthlyCasualTaken = 0;
          let monthlySickTaken = 0;
          let monthlyWfhTaken = 0;
          let monthlyPendingCount = 0;

          leaves.forEach((lv) => {
            if (lv.state === 'validate' || lv.state === 'validate1' || lv.state === 'confirm') {
              const name = (lv.holiday_status_id?.[1] || lv.name || '').toLowerCase();
              const days = Number(lv.number_of_days) || 0;
              const monthDays = countLeaveDaysInMonth(lv, curYear, curMonth);
              const isWfh = name.includes('wfh') || name.includes('work from home') || name.includes('remote');
              const isSick = name.includes('sick');

              if (isWfh) {
                wfhTaken += days;
                monthlyWfhTaken += monthDays;
              } else if (isSick) {
                sickTaken += days;
                monthlySickTaken += monthDays;
                if (monthDays > 0 && lv.state === 'confirm') monthlyPendingCount++;
              } else {
                casualTaken += days;
                monthlyCasualTaken += monthDays;
                if (monthDays > 0 && lv.state === 'confirm') monthlyPendingCount++;
              }
            }
          });

          const activeLeave = leaves.length > 0 ? {
            name: leaves[0].name || (leaves[0].holiday_status_id ? leaves[0].holiday_status_id[1] : 'Leave Request'),
            subtext: `${leaves[0].holiday_status_id ? leaves[0].holiday_status_id[1] : 'Time Off'} • ${leaves[0].number_of_days || 1} Day(s)`,
            approver: 'Reporting Manager',
            state: leaves[0].state,
          } : null;

          // 5. Fetch Real Assigned Assets live from equipment.details
          const equips = await callOdooKw('equipment.details', 'search_read', [[['use_by', '=', empId]]], {
            fields: ['id', 'name', 'tag_no', 'comp_name', 'details', 'processor', 'ram', 'state'],
          }) || [];

          const assetsList = equips.map((eq) => {
            const isLap = (eq.name || '').toLowerCase().includes('nb') || (eq.name || '').toLowerCase().includes('mac');
            const isMon = (eq.name || '').toLowerCase().includes('mn') || (eq.name || '').toLowerCase().includes('monitor');
            return {
              id: eq.id,
              title: eq.details || eq.name,
              badge: eq.tag_no ? `Tag #${eq.tag_no}` : 'Active',
              meta: eq.processor || (isLap ? 'Core Machine' : isMon ? 'Display Output' : 'Security Hardware'),
              spec: eq.ram || 'Corporate Inventory',
              type: isLap ? 'laptop' : isMon ? 'monitor' : 'key',
            };
          });

          // 6. Fetch Upcoming Birthdays from hr.employee + local profile birthday cache
          let colleagues = [];
          try {
            colleagues = await callOdooKw('hr.employee', 'search_read', [[['active', '=', true]]], {
              fields: ['id', 'name', 'job_title', 'department_id', 'birthday'],
            }) || [];
          } catch {
            // Fallback: non-HR users may only be allowed to read their own birthday
            try {
              colleagues = await callOdooKw('hr.employee', 'search_read', [[['id', '=', empId]]], {
                fields: ['id', 'name', 'job_title', 'department_id', 'birthday'],
              }) || [];
            } catch {
              colleagues = [];
            }
          }

          // Merge locally saved birthdays (from ProfilePage)
          const colleagueMap = new Map(colleagues.map((c) => [String(c.id), { ...c }]));
          try {
            const bdayRaw = localStorage.getItem('latitude_employee_birthdays_v1');
            if (bdayRaw) {
              const bdayMap = JSON.parse(bdayRaw) || {};
              Object.entries(bdayMap).forEach(([idKey, entry]) => {
                if (!entry?.birthday) return;
                const existing = colleagueMap.get(String(idKey));
                if (existing) {
                  existing.birthday = entry.birthday;
                } else {
                  colleagueMap.set(String(idKey), {
                    id: entry.id || idKey,
                    name: entry.name || 'Team Member',
                    job_title: entry.role || 'Team Member',
                    department_id: [0, entry.department || 'Latitude Techno Labs'],
                    birthday: entry.birthday,
                  });
                }
              });
            }

            // Also check current user's portal_employee_profile_v2 dateOfBirth
            const profRaw = localStorage.getItem('portal_employee_profile_v2');
            if (profRaw) {
              const prof = JSON.parse(profRaw) || {};
              if (prof.dateOfBirth) {
                const existingMe = colleagueMap.get(String(empId));
                if (existingMe) {
                  if (!existingMe.birthday) existingMe.birthday = prof.dateOfBirth;
                } else {
                  colleagueMap.set(String(empId), {
                    id: empId,
                    name: stored.name || 'Team Member',
                    job_title: prof.jobPosition || stored.job_title || 'Team Member',
                    department_id: [0, prof.department || stored.department || 'Latitude Techno Labs'],
                    birthday: prof.dateOfBirth,
                  });
                }
              }
            }
          } catch {
            // ignore
          }

          const todayMidnight = new Date(curYear, curMonth, curNow.getDate());
          const upcomingBirthdays = Array.from(colleagueMap.values())
            .filter((c) => Boolean(c.birthday))
            .map((c) => {
              const raw = String(c.birthday).trim();
              let m, d;
              if (/^\d{4}-\d{1,2}-\d{1,2}/.test(raw)) {
                const parts = raw.split('-');
                m = parseInt(parts[1], 10) - 1;
                d = parseInt(parts[2], 10);
              } else if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(raw)) {
                const parts = raw.split('/');
                d = parseInt(parts[0], 10);
                m = parseInt(parts[1], 10) - 1;
              } else {
                return null;
              }
              if (isNaN(m) || isNaN(d)) return null;
              let nextBday = new Date(curYear, m, d);
              if (nextBday < todayMidnight) nextBday = new Date(curYear + 1, m, d);
              const diffDays = Math.round((nextBday - todayMidnight) / 86400000);
              if (diffDays > 60) return null;
              const dateLabel = nextBday.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
              const countdown = diffDays === 0 ? 'Today 🎂' : diffDays === 1 ? 'Tomorrow 🎉' : `In ${diffDays}d`;
              return {
                id: `bday-${c.id}`,
                diffDays,
                name: c.name,
                role: c.job_title || 'Team Member',
                department: Array.isArray(c.department_id) ? c.department_id[1] : 'Latitude Techno Labs',
                dateLabel,
                countdown,
                avatarInitials: (c.name || 'TM')
                  .split(' ')
                  .filter(Boolean)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2),
              };
            })
            .filter(Boolean)
            .sort((a, b) => a.diffDays - b.diffDays);

          // 7. Live active poll from hr.announcement (synced with HR office polls)
          let livePoll = null;
          try {
            const annRecords = await callOdooKw('hr.announcement', 'search_read', [[]], {
              fields: ['id', 'name', 'announcement_reason', 'announcement', 'date_start', 'date_end', 'state'],
              order: 'id desc',
            });
            if (Array.isArray(annRecords)) {
              // Find latest active poll record
              const pollRec = annRecords.find((a) => {
                const name = a.name || '';
                const content = a.announcement || '';
                return name.startsWith('POLL-') || /Options:\s*/i.test(content) || /<strong>Options:<\/strong>/i.test(content);
              });

              if (pollRec) {
                const content = pollRec.announcement || '';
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

                // Check stored votes in localStorage
                let voteCounts = {};
                let userVotedId = null;
                const storageKey = `odoo_poll_votes_${pollRec.id}`;
                const userKey = `odoo_poll_user_${pollRec.id}_${empId}`;
                try {
                  if (typeof window !== 'undefined' && window.localStorage) {
                    const savedVotes = localStorage.getItem(storageKey);
                    if (savedVotes) voteCounts = JSON.parse(savedVotes);
                    userVotedId = localStorage.getItem(userKey);
                  }
                } catch (_) {}

                // Calculate totals
                let sumVotes = 0;
                optItems.forEach((_, idx) => {
                  const optId = `opt-${idx}`;
                  sumVotes += Number(voteCounts[optId]) || 0;
                });

                const options = optItems.map((optText, idx) => {
                  const optId = `opt-${idx}`;
                  const cleanText = optText.replace(/^Option\s+[A-Z]:\s*/i, '').trim();
                  const letter = String.fromCharCode(65 + idx); // A, B, C, D...
                  const votes = Number(voteCounts[optId]) || 0;
                  const percentage = sumVotes > 0 ? Math.round((votes / sumVotes) * 100) : 0;
                  return {
                    id: optId,
                    letter,
                    label: cleanText || optText,
                    votes,
                    percentage,
                  };
                });

                livePoll = {
                  id: String(pollRec.id),
                  name: pollRec.name,
                  title: pollRec.announcement_reason || 'Office Pulse Poll',
                  date_start: pollRec.date_start,
                  date_end: pollRec.date_end,
                  totalVotes: sumVotes,
                  userVotedId,
                  options,
                };
              }
            }
          } catch (e) {
            console.warn('Could not read polls from hr.announcement:', e);
          }

          // 8. Live project timesheets count & hours for this employee
          let timesheetsCount = 0;
          let timesheetsHours = 0;
          try {
            const tsLines = await callOdooKw('account.analytic.line', 'search_read', [[['employee_id', '=', empId]]], {
              fields: ['id', 'unit_amount'],
            });
            timesheetsCount = Array.isArray(tsLines) ? tsLines.length : 0;
            if (Array.isArray(tsLines)) {
              tsLines.forEach((t) => {
                timesheetsHours += Number(t.unit_amount) || 0;
              });
            }
          } catch (e) {
            console.warn('Could not count timesheets:', e);
          }

          // 9. Live projects count from project.project
          let projectsCount = 0;
          try {
            const prjs = await callOdooKw('project.project', 'search_count', [[]]);
            projectsCount = typeof prjs === 'number' ? prjs : 0;
          } catch (e) {
            console.warn('Could not count projects:', e);
          }

          // Merge profile without polluting with Aryan's default profile
          const activeUser = {
            ...storedSession,
            employee_id: empId,
            name: storedSession.name || emp.name || 'User',
            job_title: storedSession.job_title || emp.job_title || 'Software Engineer',
            department: storedSession.department || (Array.isArray(emp.department_id) ? emp.department_id[1] : 'Latitude Techno Labs'),
            location: storedSession.location || emp.work_location || 'Ahmedabad (WFO)',
            avatar_initials: (storedSession.name || emp.name || 'User')
              .split(' ')
              .map((n) => n[0])
              .join('')
              .toUpperCase()
              .slice(0, 2),
          };

          const dashboardData = {
            user: activeUser,
            attendance: {
              clockedIn: isClockedIn,
              clockInTime: clockInTime || (attendances.length > 0 && attendances[0].check_in ? formatTime(attendances[0].check_in) : '--:--'),
              shiftSeconds: shiftSeconds,
              onBreak: breakInfo.onBreak,
              workMode: 'in_office',
              weeklyLoggedHours: Number(totalWeeklyHours.toFixed(1)),
              weeklyTarget: 40.0,
              telemetryRows,
            },
            leaveQuotas: {
              casual: {
                allotted: casualAllotted,
                used: casualTaken,
                left: Math.max(0, casualAllotted - casualTaken),
              },
              vacation: {
                allotted: casualAllotted,
                used: casualTaken,
                left: Math.max(0, casualAllotted - casualTaken),
              },
              sick: {
                allotted: sickAllotted,
                used: sickTaken,
                left: Math.max(0, sickAllotted - sickTaken),
              },
              wfh: {
                allotted: wfhAllotted,
                used: wfhTaken,
                left: Math.max(0, wfhAllotted - wfhTaken),
              },
              totalAllotted: casualAllotted + sickAllotted + wfhAllotted,
              totalUsed: casualTaken + sickTaken + wfhTaken,
              totalLeft: Math.max(0, (casualAllotted + sickAllotted + wfhAllotted) - (casualTaken + sickTaken + wfhTaken)),
              monthly: {
                monthLabel,
                leavesTaken: monthlyCasualTaken + monthlySickTaken,
                casualTaken: monthlyCasualTaken,
                sickTaken: monthlySickTaken,
                wfhTaken: monthlyWfhTaken,
                pendingCount: monthlyPendingCount,
              },
              activeRequest: activeLeave ? {
                title: activeLeave.name,
                subtext: activeLeave.subtext,
                approver: activeLeave.approver,
                status: activeLeave.state === 'confirm'
                  ? 'Pending Review'
                  : (activeLeave.state === 'validate' || activeLeave.state === 'validate1')
                  ? 'Approved'
                  : activeLeave.state === 'refuse'
                  ? 'Rejected'
                  : 'Pending Review',
              } : null,
            },
            assets: assetsList,
            poll: livePoll,
            birthdays: upcomingBirthdays,
            timesheetsCount,
            timesheetsHours: Number(timesheetsHours.toFixed(1)),
            projectsCount,
          };

          return { data: dashboardData };
        } catch (err) {
          console.error('getEmployeeDashboard error:', err);
          return { error: { message: err.message || 'Failed to fetch dashboard' } };
        }
      },
      providesTags: ['Dashboard'],
    }),

    updateProfile: builder.mutation({
      queryFn: async (updatedData) => {
        try {
          const stored = getStoredSession() || {};
          const empId = stored.employee_id || 7;
          // 1. Try to sync with Odoo ORM hr.employee
          try {
            await callOdooKw('hr.employee', 'write', [[empId], {
              name: updatedData.name,
              job_title: updatedData.job_title,
              work_location: updatedData.location,
            }]);
          } catch (e) {
            console.warn('Odoo hr.employee write skipped, updating session locally:', e);
          }

          // 2. Update local storage session
          saveSession(updatedData);

          return { data: updatedData };
        } catch (err) {
          console.error('updateProfile failed:', err);
          return { error: { message: err.message || 'Profile update failed' } };
        }
      },
      invalidatesTags: ['Dashboard', 'Profile'],
    }),

    togglePunch: builder.mutation({
      queryFn: async () => {
        const formatOdooUtcNow = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
        try {
          let empId = await getEffectiveEmployeeId();

          // Check if the employee currently has an open real attendance record
          let openReal = await fetchHrAttendances(
            [['employee_id', '=', empId], ['check_out', '=', false]],
            ['id', 'check_in', 'check_out', 'worked_hours', 'is_leave', 'is_auto_absent'],
            { order: 'check_in desc', limit: 5 }
          );

          const cleanupAutoAbsentOverlap = async (minCheckIn = null) => {
            try {
              const allRecent = await fetchHrAttendances(
                [['employee_id', '=', empId]],
                ['id', 'check_in', 'check_out', 'is_auto_absent'],
                { order: 'id desc', limit: 15, excludeAutoAbsent: false }
              );
              const todayUtc = new Date().toISOString().slice(0, 10);
              const blockingIds = allRecent
                .filter((a) => {
                  if (!a.is_auto_absent) return false;
                  if (!a.check_out) return true;
                  if (minCheckIn && a.check_in >= minCheckIn) return true;
                  return String(a.check_in || '').startsWith(todayUtc);
                })
                .map((a) => a.id);
              if (blockingIds.length > 0) {
                await callOdooKw('hr.attendance', 'unlink', [blockingIds], {});
              }
            } catch (cleanupErr) {
              console.warn('Auto-absent cleanup skipped:', cleanupErr);
            }
          };

          let att = null;
          let manualFailed = false;
          let result = null;

          try {
            result = await callOdooKw(
              'hr.employee',
              'attendance_manual',
              [[empId], 'hr_attendance.manual_attendance'],
              {}
            );
          } catch (punchErr) {
            const msg = String(punchErr?.message || '').toLowerCase();
            if (msg.includes('does not exist') || msg.includes('deleted') || msg.includes('missingerror')) {
              resetVerifiedEmployeeCache();
              empId = await getEffectiveEmployeeId(true);
              openReal = await fetchHrAttendances(
                [['employee_id', '=', empId], ['check_out', '=', false]],
                ['id', 'check_in', 'check_out', 'worked_hours', 'is_leave', 'is_auto_absent'],
                { order: 'check_in desc', limit: 5 }
              );
              try {
                result = await callOdooKw(
                  'hr.employee',
                  'attendance_manual',
                  [[empId], 'hr_attendance.manual_attendance'],
                  {}
                );
              } catch {
                manualFailed = true;
              }
            } else {
              manualFailed = true;
            }
          }

          if (result?.warning) {
            manualFailed = true;
          }

          if (!manualFailed && result?.action?.attendance?.id) {
            att = result.action.attendance;
            // If we intended to punch out an open real attendance but attendance_manual touched a different/placeholder record, close the real one
            if (openReal.length > 0 && att.id !== openReal[0].id && !att.check_out) {
              manualFailed = true;
            }
          }

          if (manualFailed) {
            const nowUtc = formatOdooUtcNow();
            if (openReal.length > 0) {
              // Punch Out: close the open real attendance record
              const targetAtt = openReal[0];
              try {
                await callOdooKw('hr.attendance', 'write', [[targetAtt.id], { check_out: nowUtc }], {});
              } catch {
                await cleanupAutoAbsentOverlap(targetAtt.check_in);
                await callOdooKw('hr.attendance', 'write', [[targetAtt.id], { check_out: nowUtc }], {});
              }
              const updated = await callOdooKw(
                'hr.attendance',
                'read',
                [[targetAtt.id], ['id', 'check_in', 'check_out', 'worked_hours']],
                {}
              );
              att = updated?.[0] || { ...targetAtt, check_out: nowUtc };
            } else {
              // Punch In: clear blocking today/open auto-absent placeholder and create attendance
              await cleanupAutoAbsentOverlap();
              try {
                const retryRes = await callOdooKw(
                  'hr.employee',
                  'attendance_manual',
                  [[empId], 'hr_attendance.manual_attendance'],
                  {}
                );
                att = retryRes?.action?.attendance || null;
              } catch {
                const createdId = await callOdooKw('hr.attendance', 'create', [{ employee_id: empId, check_in: nowUtc }], {});
                const created = await callOdooKw(
                  'hr.attendance',
                  'read',
                  [[createdId], ['id', 'check_in', 'check_out', 'worked_hours']],
                  {}
                );
                att = created?.[0] || { id: createdId, check_in: nowUtc, check_out: false };
              }
            }
          }

          if (!att || !att.id) {
            const latest = await fetchHrAttendances(
              [['employee_id', '=', empId]],
              ['id', 'check_in', 'check_out', 'worked_hours', 'is_leave', 'is_auto_absent'],
              { order: 'id desc', limit: 5 }
            );
            att = latest?.[0] || {};
          }
          const isClockedIn = Boolean(att.id && !att.check_out);

          // If punched out, clear break state
          if (!isClockedIn) {
            clearBreakState();
          }

          return {
            data: {
              clockedIn: isClockedIn,
              clockInTime: att.check_in ? formatTime(att.check_in) : '',
              clockOutTime: att.check_out ? formatTime(att.check_out) : '',
              workedHours: att.worked_hours || 0,
            },
          };
        } catch (err) {
          console.error('togglePunch failed:', err);
          return { error: { message: err.message || 'Punch toggle failed' } };
        }
      },
      invalidatesTags: ['Dashboard', 'Attendance'],
    }),

    toggleBreak: builder.mutation({
      queryFn: async () => {
        const current = getStoredBreakState();
        if (!current.onBreak) {
          // Starting Tea Break
          const updated = {
            onBreak: true,
            breakStartTime: Date.now(),
            accumulatedBreakSeconds: current.accumulatedBreakSeconds || 0,
          };
          saveBreakState(updated);
          return { data: { onBreak: true } };
        } else {
          // Ending Tea Break - Back to Work
          const duration = current.breakStartTime
            ? Math.max(0, Math.floor((Date.now() - current.breakStartTime) / 1000))
            : 0;
          const updated = {
            onBreak: false,
            breakStartTime: null,
            accumulatedBreakSeconds: (current.accumulatedBreakSeconds || 0) + duration,
          };
          saveBreakState(updated);
          return { data: { onBreak: false } };
        }
      },
      invalidatesTags: ['Dashboard'],
    }),

    submitLeaveRequest: builder.mutation({
      queryFn: async (payload) => {
        try {
          const stored = getStoredSession() || {};
          let empId = stored.employee_id;
          if (!empId && stored.id) {
            try {
              const emps = await callOdooKw('hr.employee', 'search_read', [[['user_id', '=', stored.id]]], { fields: ['id'] });
              if (emps && emps.length > 0) empId = emps[0].id;
            } catch (e) {
              console.warn('Could not resolve empId for leave:', e);
            }
          }
          if (!empId) empId = 3;

          const startDate = payload.startDate || new Date().toISOString().split('T')[0];
          const endDate = payload.endDate || startDate;
          const days = Number(payload.days) || 1;

          let holidayStatusId = 1; // Default Paid Time Off
          if (!isNaN(Number(payload.leaveType)) && Number(payload.leaveType) > 0) {
            holidayStatusId = Number(payload.leaveType);
          } else if (payload.leaveType === 'sick') {
            holidayStatusId = 2;
          } else if (payload.leaveType === 'compensatory') {
            holidayStatusId = 3;
          } else if (payload.leaveType === 'wfh') {
            holidayStatusId = 5;
          }

          const res = await callOdooKw('hr.leave', 'create', [
            {
              name: payload.reason || payload.leaveLabel || 'Time Off Request',
              holiday_status_id: holidayStatusId,
              holiday_type: 'employee',
              employee_id: empId,
              date_from: `${startDate} 00:00:00`,
              date_to: `${endDate} 23:59:59`,
              request_date_from: startDate,
              request_date_to: endDate,
              number_of_days: days,
            },
          ]);
          return { data: { id: res } };
        } catch (err) {
          console.error('submitLeaveRequest failed:', err);
          return { error: { message: err.message || 'Leave request failed' } };
        }
      },
      invalidatesTags: ['Dashboard', 'Leaves'],
    }),

    submitPollVote: builder.mutation({
      queryFn: async ({ pollId, optionId, userId }) => {
        try {
          if (!pollId || !optionId) {
            return { error: { message: 'Missing pollId or optionId' } };
          }
          const storageKey = `odoo_poll_votes_${pollId}`;
          const ballotsKey = `odoo_poll_ballots_${pollId}`;
          const userKey = `odoo_poll_user_${pollId}_${userId || 'default'}`;

          let voteCounts = {};
          let ballots = {};
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              const savedVotes = localStorage.getItem(storageKey);
              if (savedVotes) voteCounts = JSON.parse(savedVotes);
              const savedBallots = localStorage.getItem(ballotsKey);
              if (savedBallots) ballots = JSON.parse(savedBallots);

              const previousVote = ballots[userId] || localStorage.getItem(userKey);

              // If user is switching their vote, decrement previous vote
              if (previousVote && previousVote !== optionId && voteCounts[previousVote] > 0) {
                voteCounts[previousVote] = Math.max(0, voteCounts[previousVote] - 1);
              }

              // Increment new option vote
              voteCounts[optionId] = (Number(voteCounts[optionId]) || 0) + 1;
              ballots[userId] = optionId;

              localStorage.setItem(storageKey, JSON.stringify(voteCounts));
              localStorage.setItem(ballotsKey, JSON.stringify(ballots));
              localStorage.setItem(userKey, optionId);
            }
          } catch (_) {}

          return { data: { success: true, pollId, optionId } };
        } catch (err) {
          console.error('submitPollVote error:', err);
          return { error: { message: err.message || 'Vote failed' } };
        }
      },
      invalidatesTags: ['Dashboard', 'Poll'],
    }),

    getSuperAdminDashboard: builder.query({
      queryFn: async () => {
        try {
          await ensureAuthenticated();
          const storedSession = getStoredSession() || {};
          let empId = storedSession.employee_id;
          if (!empId && storedSession.id) {
            try {
              const emps = await callOdooKw('hr.employee', 'search_read', [[['user_id', '=', storedSession.id]]], { fields: ['id'] });
              if (emps && emps.length > 0) empId = emps[0].id;
            } catch (e) {
              console.warn('Could not resolve employee id:', e);
            }
          }
          if (!empId) empId = 3;

          // 0. Live Employees from hr.employee for total headcount
          let rawEmployees = [];
          try {
            rawEmployees = (await callOdooKw('hr.employee', 'search_read', [[]], {
              fields: ['id', 'name'],
            })) || [];
          } catch (e) {
            console.warn('Could not read hr.employee:', e);
          }

          // 1. Live Projects from project.project
          let rawProjects = [];
          try {
            rawProjects = (await callOdooKw('project.project', 'search_read', [[]], {
              fields: ['id', 'name', 'task_count', 'date'],
              order: 'create_date desc',
              limit: 10,
            })) || [];
          } catch (e) {
            console.warn('Could not read project.project:', e);
          }

          // 2. Live Tasks from project.task
          let rawTasks = [];
          try {
            rawTasks = (await callOdooKw('project.task', 'search_read', [[]], {
              fields: ['id', 'name', 'project_id', 'stage_id', 'date_deadline'],
              order: 'create_date desc',
              limit: 20,
            })) || [];
          } catch (e) {
            console.warn('Could not read project.task:', e);
          }

          // 3. Live Attendances from hr.attendance (search + read, exclude auto-absent/leave)
          let rawAttendances = [];
          try {
            rawAttendances = await fetchHrAttendances(
              [],
              ['id', 'employee_id', 'check_in', 'check_out', 'worked_hours', 'is_leave', 'is_auto_absent'],
              { order: 'check_in desc', limit: 200 }
            );
          } catch (e) {
            console.warn('Could not read hr.attendance:', e);
          }

          // 4. Live Leaves from hr.leave
          let rawLeaves = [];
          try {
            rawLeaves = (await callOdooKw('hr.leave', 'search_read', [[]], {
              fields: ['id', 'employee_id', 'holiday_status_id', 'request_date_from', 'request_date_to', 'state', 'number_of_days'],
              order: 'create_date desc',
              limit: 10,
            })) || [];
          } catch (e) {
            console.warn('Could not read hr.leave:', e);
          }

          // 5. Live Leave Allocations from hr.leave.allocation
          let rawAllocations = [];
          try {
            rawAllocations = (await callOdooKw('hr.leave.allocation', 'search_read', [[['employee_id', '=', empId], ['state', '=', 'validate']]], {
              fields: ['id', 'holiday_status_id', 'number_of_days'],
            })) || [];
          } catch (e) {
            console.warn('Could not read hr.leave.allocation:', e);
          }

          // 6. Live Timesheets from account.analytic.line
          let rawTimesheets = [];
          try {
            rawTimesheets = (await callOdooKw('account.analytic.line', 'search_read', [[]], {
              fields: ['id', 'name', 'unit_amount', 'date', 'project_id', 'employee_id'],
              order: 'date desc',
              limit: 20,
            })) || [];
          } catch (e) {
            console.warn('Could not read account.analytic.line:', e);
          }

          // Process metrics dynamically
          const nowDt = new Date();
          const curMonthPrefix = `${nowDt.getFullYear()}-${String(nowDt.getMonth() + 1).padStart(2, '0')}`;
          const myAttendances = rawAttendances.filter((a) => a.employee_id && a.employee_id[0] === empId);
          const activePunch = myAttendances.find((a) => !a.check_out);
          const isPresentToday =
            Boolean(activePunch) ||
            (myAttendances.length > 0 &&
              myAttendances[0].check_in &&
              new Date(myAttendances[0].check_in.replace(' ', 'T') + 'Z').toDateString() === nowDt.toDateString());

          const myPresentDaysThisMonth = new Set(
            myAttendances
              .filter((a) => a.check_in && a.check_in.startsWith(curMonthPrefix))
              .map((a) => a.check_in.split(' ')[0])
          ).size;
          let elapsedWorkdaysThisMonth = 0;
          for (let d = 1; d <= nowDt.getDate(); d++) {
            const dow = new Date(nowDt.getFullYear(), nowDt.getMonth(), d).getDay();
            if (dow !== 0 && dow !== 6) elapsedWorkdaysThisMonth++;
          }
          const attendancePercent =
            elapsedWorkdaysThisMonth > 0
              ? Math.min(100, Math.round((myPresentDaysThisMonth / elapsedWorkdaysThisMonth) * 100))
              : 0;

          let totalAllocatedDays = 0;
          rawAllocations.forEach((alloc) => {
            totalAllocatedDays += Number(alloc.number_of_days) || 0;
          });
          let myTakenDays = 0;
          rawLeaves
            .filter(
              (l) =>
                l.employee_id &&
                l.employee_id[0] === empId &&
                (l.state === 'validate' || l.state === 'validate1' || l.state === 'confirm')
            )
            .forEach((l) => {
              myTakenDays += Number(l.number_of_days) || 0;
            });
          const leaveBalanceDays = Math.max(0, totalAllocatedDays - myTakenDays);

          const todayIso = nowDt.toISOString().split('T')[0];
          const overdueTasksCount = rawTasks.filter((t) => t.date_deadline && t.date_deadline < todayIso).length;

          // Upcoming / Active Leaves (exclude refused)
          const upcomingLeaves = rawLeaves
            .filter((l) => l.state !== 'refuse')
            .map((l) => {
              const empName = l.employee_id ? l.employee_id[1] : 'Employee';
              const initials = empName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2);
              const leaveType = l.holiday_status_id ? l.holiday_status_id[1] : 'Leave';
              const dateStr = l.request_date_from && l.request_date_to
                ? `${l.request_date_from} • ${l.request_date_to}`
                : (l.request_date_from || 'Scheduled');
              let statusLabel = 'Applied';
              let statusColor = 'bg-slate-100 text-slate-700 border-slate-200';
              if (l.state === 'validate' || l.state === 'validate1') {
                statusLabel = 'Approved';
                statusColor = 'bg-orange-50 text-orange-700 border-orange-200';
              } else if (l.state === 'confirm') {
                statusLabel = 'Pending';
                statusColor = 'bg-orange-50 text-orange-700 border-orange-200';
              }
              return {
                id: l.id,
                name: empName,
                initials,
                leaveType,
                dateStr,
                statusLabel,
                statusColor,
              };
            });

          // Calculate dynamic Mon - Fri attendance rates from live hr.attendance records
          const currentDayOfWeek = nowDt.getDay();
          const mondayDate = new Date(nowDt);
          mondayDate.setDate(nowDt.getDate() - (currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1));
          const mondayIso = mondayDate.toISOString().split('T')[0];

          const weeklyRates = [0, 0, 0, 0, 0];
          for (let i = 0; i < 5; i++) {
            const d = new Date(mondayDate);
            d.setDate(mondayDate.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            const countForDay = rawAttendances.filter((a) => a.check_in && a.check_in.startsWith(dateStr)).length;
            const totalEmps = rawEmployees.length || 1;
            weeklyRates[i] = countForDay > 0 ? Math.min(100, Math.round((countForDay / totalEmps) * 100)) : 0;
          }

          // Projects list from live project.project
          const projectsList = rawProjects.slice(0, 4).map((p) => {
            const dueStr = p.date ? `Due: ${p.date}` : 'Ongoing';
            const progress = p.task_count > 0 ? Math.min(100, p.task_count * 25) : 0;
            return {
              id: p.id,
              name: p.name,
              progress,
              dueStr,
              tasksCount: p.task_count || 0,
            };
          });

          // Timesheets from live account.analytic.line scoped to signed-in user for this week
          let loggedHours = 0;
          rawTimesheets
            .filter((t) => (!t.employee_id || t.employee_id[0] === empId) && (!t.date || t.date >= mondayIso))
            .forEach((t) => {
              loggedHours += Number(t.unit_amount) || 0;
            });
          loggedHours = Math.round(loggedHours * 10) / 10;
          const requiredHours = 40;
          const timesheetPercent = Math.min(100, Math.round((loggedHours / (requiredHours || 1)) * 100));

          // Activity Timeline derived from real records
          const activities = [];
          if (rawTimesheets.length > 0) {
            activities.push({
              id: 'act-ts-1',
              title: `Logged timesheet for ${rawTimesheets[0].name || 'Project Work'}`,
              time: rawTimesheets[0].date || 'Recent',
              color: 'bg-orange-500',
            });
          }
          if (rawLeaves.length > 0) {
            activities.push({
              id: 'act-lv-1',
              title: `Leave request "${rawLeaves[0].holiday_status_id?.[1] || 'Leave'}" is ${rawLeaves[0].state === 'validate' ? 'approved' : 'pending review'}`,
              time: rawLeaves[0].request_date_from || 'Recent',
              color: 'bg-orange-500',
            });
          }
          if (rawProjects.length > 0) {
            activities.push({
              id: 'act-pr-1',
              title: `Active project: "${rawProjects[0].name}"`,
              time: 'Recent',
              color: 'bg-orange-500',
            });
          }
          if (rawAttendances.length > 0) {
            activities.push({
              id: 'act-att-1',
              title: `Attendance logged for ${rawAttendances[0].employee_id?.[1] || 'Employee'}`,
              time: 'Today',
              color: 'bg-orange-500',
            });
          }

          return {
            data: {
              user: storedSession,
              attendance: {
                percent: attendancePercent,
                isPresentToday,
                weeklyBarData: weeklyRates,
              },
              leaveBalance: {
                totalDays: leaveBalanceDays,
                carryForward: 0,
              },
              tasks: {
                totalCount: rawTasks.length,
                overdueCount: overdueTasksCount,
              },
              projects: {
                totalCount: rawProjects.length,
                list: projectsList,
              },
              timesheet: {
                loggedHours,
                requiredHours,
                percent: timesheetPercent,
                remainingHours: Math.max(0, requiredHours - loggedHours),
              },
              upcomingLeaves,
              recentActivities: activities,
            },
          };
        } catch (err) {
          console.error('getSuperAdminDashboard error:', err);
          return { error: { message: err.message || 'Failed to fetch dashboard' } };
        }
      },
      providesTags: ['Dashboard'],
    }),
  }),
});

export const {
  useGetEmployeeDashboardQuery,
  useGetSuperAdminDashboardQuery,
  useUpdateProfileMutation,
  useTogglePunchMutation,
  useToggleBreakMutation,
  useSubmitLeaveRequestMutation,
  useSubmitPollVoteMutation,
} = apiSlice;
