// src/services/employeeService.js
// Enterprise Employee & Super Admin Management Service
// Full Role Hierarchies, Granular Backend Permission Mapping & Live Odoo 14 Integration

import { callOdooKw } from './api/apiSlice';

const EMPLOYEES_STORAGE_KEY = 'latitude_enterprise_employees';
const PASSWORDS_STORAGE_KEY = 'latitude_custom_passwords';

// 1. Full Role Hierarchies across all enterprise departments
export const SYSTEM_ROLES = [
  // Executive Governance
  {
    id: 'super_admin',
    label: 'Super Admin',
    category: 'Executive Governance',
    department: 'Executive Leadership',
    color: 'indigo',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    description: 'Unrestricted master authority across all portal modules, users, and security settings',
  },

  // HR Hierarchy
  {
    id: 'super_hr',
    label: 'Super HR',
    category: 'People Operations',
    department: 'Human Resources',
    color: 'purple',
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
    description: 'Top HR authority: Full employee management, leave policies, reviews, and office polls',
  },
  {
    id: 'hr_admin',
    label: 'HR Administrator',
    category: 'People Operations',
    department: 'Human Resources',
    color: 'fuchsia',
    badgeColor: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    description: 'Full employee directory, attendance administration, and leave approvals',
  },
  {
    id: 'hr_manager',
    label: 'HR Manager',
    category: 'People Operations',
    department: 'Human Resources',
    color: 'violet',
    badgeColor: 'bg-violet-50 text-violet-700 border-violet-200',
    description: 'Appraisal manager, leave approver, and attendance records oversight',
  },
  {
    id: 'hr_officer',
    label: 'HR Officer',
    category: 'People Operations',
    department: 'Human Resources',
    color: 'sky',
    badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
    description: 'Employee profile onboarding, attendance verification, and leave inquiries',
  },

  // IT & Infrastructure Hierarchy
  {
    id: 'it_admin',
    label: 'IT Administrator',
    category: 'Infrastructure',
    department: 'Infrastructure Operations',
    color: 'rose',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    description: 'Hardware equipment manager, server issue resolver, and infrastructure tickets admin',
  },
  {
    id: 'it_officer',
    label: 'IT Support Officer',
    category: 'Infrastructure',
    department: 'Infrastructure Operations',
    color: 'teal',
    badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
    description: 'Hardware diagnostics, helpdesk ticket assignment, and office tech support',
  },

  // Squad Leadership & Project Hierarchy
  {
    id: 'project_manager',
    label: 'Project Manager',
    category: 'Squad Leadership',
    department: 'Engineering & Cloud Systems',
    color: 'emerald',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Project workspace administrator, analytic timesheets sign-off, and squad evaluations',
  },
  {
    id: 'team_lead',
    label: 'Team Lead (TL)',
    category: 'Squad Leadership',
    department: 'Engineering & Cloud Systems',
    color: 'amber',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    description: 'Squad tasks management, timesheet approver, and peer reviewer',
  },

  // Core Contributor
  {
    id: 'employee',
    label: 'Standard Employee',
    category: 'Core Contributor',
    department: 'Engineering & Cloud Systems',
    color: 'blue',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    description: 'Employee self-service: Attendance check-in/out, personal leave requests, and timesheets',
  },
];

export const DEPARTMENTS = [
  'Engineering & Cloud Systems',
  'Human Resources',
  'Infrastructure Operations',
  'Quality Assurance',
  'Product & UI/UX Design',
  'Executive Leadership',
];

// 2. Granular Backend Permission Modules & Group Mappings
export const PERMISSION_MODULES = [
  {
    id: 'employees',
    name: 'Employees',
    category: 'Human Resources',
    iconName: 'Users',
    description: 'Workforce records, profiles, and hierarchy',
    options: [
      { id: 'none', label: 'None', groupIds: [] },
      { id: 'officer', label: 'Officer', groupIds: [15] },
      { id: 'admin', label: 'Administrator', groupIds: [15, 16] },
    ],
  },
  {
    id: 'time_off',
    name: 'Time Off & Leaves',
    category: 'Human Resources',
    iconName: 'CalendarCheck',
    description: 'Leave allocations, vacation requests, and absence approvals',
    options: [
      { id: 'none', label: 'None', groupIds: [] },
      { id: 'responsible', label: 'Responsible (Approver)', groupIds: [32] },
      { id: 'all_approver', label: 'All Approver', groupIds: [32, 33] },
      { id: 'admin', label: 'Administrator', groupIds: [32, 33, 34] },
    ],
  },
  {
    id: 'attendances',
    name: 'Attendances',
    category: 'Human Resources',
    iconName: 'Clock',
    description: 'Daily check-in / check-out, manual punches, and timesheet telemetry',
    options: [
      { id: 'none', label: 'None', groupIds: [] },
      { id: 'manual', label: 'Manual Punch (Self)', groupIds: [27] },
      { id: 'officer', label: 'Officer', groupIds: [27, 28] },
      { id: 'admin', label: 'Administrator', groupIds: [27, 28, 29] },
    ],
  },
  {
    id: 'appraisal',
    name: 'Reviews & Appraisals',
    category: 'Human Resources',
    iconName: 'Award',
    description: 'Quarterly reviews, goal appraisals, and evaluation scores',
    options: [
      { id: 'none', label: 'None', groupIds: [] },
      { id: 'employee', label: 'Employee', groupIds: [44] },
      { id: 'manager', label: 'Manager Reviewer', groupIds: [44, 45] },
      { id: 'super_admin', label: 'Super Admin Reviewer', groupIds: [44, 45, 37] },
    ],
  },
  {
    id: 'projects',
    name: 'Projects',
    category: 'Services & Operations',
    iconName: 'FolderKanban',
    description: 'Project workspaces, task assignments, and delivery milestones',
    options: [
      { id: 'none', label: 'None', groupIds: [] },
      { id: 'user', label: 'User', groupIds: [60] },
      { id: 'admin', label: 'Administrator', groupIds: [60, 61] },
    ],
  },
  {
    id: 'timesheets',
    name: 'Timesheets',
    category: 'Services & Operations',
    iconName: 'FileSpreadsheet',
    description: 'Analytic billable line logging and squad timesheet approvals',
    options: [
      { id: 'none', label: 'None', groupIds: [] },
      { id: 'own', label: 'See Own Timesheets', groupIds: [72] },
      { id: 'approver', label: 'Approver', groupIds: [72, 73] },
      { id: 'admin', label: 'Administrator', groupIds: [72, 73, 74] },
    ],
  },
  {
    id: 'it_tickets',
    name: 'IT & Server Tickets',
    category: 'IT & Infrastructure',
    iconName: 'LifeBuoy',
    description: 'Helpdesk issues, incident escalation, and server diagnostics',
    options: [
      { id: 'none', label: 'None', groupIds: [] },
      { id: 'officer', label: 'IT Support Officer', groupIds: [35] },
      { id: 'admin', label: 'IT Admin & Server Issue Admin', groupIds: [35, 36, 38] },
    ],
  },
  {
    id: 'equipment',
    name: 'Hardware & Equipment',
    category: 'IT & Infrastructure',
    iconName: 'Laptop',
    description: 'Laptops, monitors, assets inventory, and equipment management',
    options: [
      { id: 'none', label: 'None', groupIds: [] },
      { id: 'manager', label: 'Equipment Manager', groupIds: [17] },
    ],
  },
  {
    id: 'voting',
    name: 'Office Pulse Polls',
    category: 'Community & Culture',
    iconName: 'Vote',
    description: 'Company-wide voting, workplace pulse surveys, and all-hands polls',
    options: [
      { id: 'none', label: 'None', groupIds: [] },
      { id: 'user', label: 'Voting User', groupIds: [24] },
      { id: 'admin', label: 'Employee Voting Admin', groupIds: [24, 25] },
    ],
  },
  {
    id: 'admin_access',
    name: 'System Governance',
    category: 'Administration',
    iconName: 'ShieldAlert',
    description: 'Top-level portal control, user provisioning, and full access settings',
    options: [
      { id: 'none', label: 'None (Standard User)', groupIds: [1] },
      { id: 'settings', label: 'Access Rights Admin', groupIds: [1, 2] },
      { id: 'super_admin', label: 'Full Super Admin Master', groupIds: [1, 2, 3, 68] },
    ],
  },
];

// 3. Recommended permission mapping per role preset (editable by Super Admin)
export const DEFAULT_ROLE_PERMISSIONS = {
  super_admin: {
    employees: 'admin',
    time_off: 'admin',
    attendances: 'admin',
    appraisal: 'super_admin',
    projects: 'admin',
    timesheets: 'admin',
    it_tickets: 'admin',
    equipment: 'manager',
    voting: 'admin',
    admin_access: 'super_admin',
  },
  super_hr: {
    employees: 'admin',
    time_off: 'admin',
    attendances: 'admin',
    appraisal: 'super_admin',
    projects: 'user',
    timesheets: 'approver',
    it_tickets: 'none',
    equipment: 'none',
    voting: 'admin',
    admin_access: 'none',
  },
  hr_admin: {
    employees: 'admin',
    time_off: 'admin',
    attendances: 'admin',
    appraisal: 'manager',
    projects: 'none',
    timesheets: 'own',
    it_tickets: 'none',
    equipment: 'none',
    voting: 'user',
    admin_access: 'none',
  },
  hr_manager: {
    employees: 'officer',
    time_off: 'all_approver',
    attendances: 'officer',
    appraisal: 'manager',
    projects: 'none',
    timesheets: 'own',
    it_tickets: 'none',
    equipment: 'none',
    voting: 'user',
    admin_access: 'none',
  },
  hr_officer: {
    employees: 'officer',
    time_off: 'responsible',
    attendances: 'officer',
    appraisal: 'employee',
    projects: 'none',
    timesheets: 'own',
    it_tickets: 'none',
    equipment: 'none',
    voting: 'user',
    admin_access: 'none',
  },
  it_admin: {
    employees: 'none',
    time_off: 'responsible',
    attendances: 'manual',
    appraisal: 'employee',
    projects: 'admin',
    timesheets: 'approver',
    it_tickets: 'admin',
    equipment: 'manager',
    voting: 'user',
    admin_access: 'none',
  },
  it_officer: {
    employees: 'none',
    time_off: 'none',
    attendances: 'manual',
    appraisal: 'employee',
    projects: 'user',
    timesheets: 'own',
    it_tickets: 'officer',
    equipment: 'none',
    voting: 'user',
    admin_access: 'none',
  },
  project_manager: {
    employees: 'none',
    time_off: 'all_approver',
    attendances: 'manual',
    appraisal: 'manager',
    projects: 'admin',
    timesheets: 'admin',
    it_tickets: 'none',
    equipment: 'none',
    voting: 'user',
    admin_access: 'none',
  },
  team_lead: {
    employees: 'none',
    time_off: 'responsible',
    attendances: 'manual',
    appraisal: 'employee',
    projects: 'user',
    timesheets: 'approver',
    it_tickets: 'none',
    equipment: 'none',
    voting: 'user',
    admin_access: 'none',
  },
  employee: {
    employees: 'none',
    time_off: 'none',
    attendances: 'manual',
    appraisal: 'employee',
    projects: 'user',
    timesheets: 'own',
    it_tickets: 'none',
    equipment: 'none',
    voting: 'user',
    admin_access: 'none',
  },
};

// 4. Helper to compute real Odoo group IDs from selected permissions
export function computeGroupIds(permissions = {}) {
  const groupSet = new Set([1]); // Internal user always included

  PERMISSION_MODULES.forEach((mod) => {
    const selectedOptId = permissions[mod.id] || 'none';
    const opt = mod.options.find((o) => o.id === selectedOptId);
    if (opt && Array.isArray(opt.groupIds)) {
      opt.groupIds.forEach((gid) => groupSet.add(gid));
    }
  });

  return Array.from(groupSet);
}

// Helper to load passwords map
function getCustomPasswords() {
  try {
    const raw = localStorage.getItem(PASSWORDS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

// Helper to save passwords map
function saveCustomPasswords(passwords) {
  try {
    localStorage.setItem(PASSWORDS_STORAGE_KEY, JSON.stringify(passwords));
  } catch (e) {
    console.error('Failed to save passwords', e);
  }
}

// Retrieve full employee directory (100% dynamic from backend)
export function getAllEmployees() {
  try {
    const stored = localStorage.getItem(EMPLOYEES_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Clean out any old mock data from previous sessions
      const valid = Array.isArray(parsed)
        ? parsed.filter(
            (e) =>
              !e.email?.includes('@test.com') &&
              e.email !== 'jaimin.p@gmail.com' &&
              e.name !== 'Sarah Chen (HR Admin)' &&
              e.name !== 'Karan Shah (IT Admin)' &&
              e.name !== 'Super Admin Master'
          )
        : [];
      if (Array.isArray(parsed) && valid.length !== parsed.length) {
        saveAllEmployees(valid);
      }
      return valid;
    }
    return [];
  } catch (e) {
    console.error('Failed to load employees from local storage', e);
    return [];
  }
}

// Save complete employee directory
export function saveAllEmployees(employees) {
  try {
    localStorage.setItem(EMPLOYEES_STORAGE_KEY, JSON.stringify(employees));
  } catch (e) {
    console.error('Failed to persist employees', e);
  }
}

// Live fetch from Odoo 14 backend hr.employee
export async function fetchEmployeesFromBackend() {
  try {
    const raw = await callOdooKw('hr.employee', 'search_read', [[]], {
      fields: ['id', 'name', 'work_email', 'job_title', 'department_id', 'user_id', 'active', 'mobile_phone', 'work_phone'],
      order: 'name asc',
    });
    if (Array.isArray(raw) && raw.length > 0) {
      const mapped = raw.map((emp) => {
        const initials = (emp.name || 'EM')
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);
        const deptName = Array.isArray(emp.department_id) ? emp.department_id[1] : 'Latitude Techno Labs';
        const isSuper = (emp.name || '').toLowerCase().includes('admin') || (emp.name || '').toLowerCase().includes('aryan');
        const isHr = (emp.name || '').toLowerCase().includes('hr');
        const isIt = (emp.name || '').toLowerCase().includes('it');
        const role = isSuper ? 'super_admin' : isHr ? 'super_hr' : isIt ? 'it_admin' : 'employee';
        const roleLabel = isSuper ? 'Super Admin' : isHr ? 'Super HR' : isIt ? 'IT Administrator' : (emp.job_title || 'Standard Employee');

        return {
          id: emp.user_id ? emp.user_id[0] : emp.id,
          employee_id: emp.id,
          name: emp.name,
          username: emp.work_email ? emp.work_email.split('@')[0] : emp.name.toLowerCase().replace(/\s+/g, '.'),
          email: emp.work_email || `${emp.name.toLowerCase().replace(/\s+/g, '.')}@latitudetechnolabs.org`,
          role,
          roleLabel,
          badge_id: `EMP-${emp.id}00`,
          job_title: emp.job_title || roleLabel,
          department: deptName,
          workMobile: emp.mobile_phone || '+91 98765 00000',
          workPhone: emp.work_phone || '+91 79 4000 0000',
          workingType: 'Hybrid',
          standard_hours: '09:00 - 18:00 IST',
          location: 'Ahmedabad HQ',
          node: 'HQ-EMEA-01',
          status: emp.active !== false ? 'Active' : 'Inactive',
          manager: 'Leadership Board',
          avatar_initials: initials,
          permissions: DEFAULT_ROLE_PERMISSIONS[role] || DEFAULT_ROLE_PERMISSIONS.employee,
        };
      });
      saveAllEmployees(mapped);
      return mapped;
    }
  } catch (e) {
    console.warn('Could not fetch employees from live Odoo backend:', e);
  }
  return getAllEmployees();
}

// Get single employee by ID
export function getEmployeeById(id) {
  const employees = getAllEmployees();
  return employees.find((e) => String(e.id) === String(id) || String(e.employee_id) === String(id)) || null;
}

// Super Admin / HR: Create new employee with customized permissions & live Odoo backend sync
export async function createEmployee(data) {
  const employees = getAllEmployees();

  const cleanName = (data.name || '').trim();
  const cleanEmail = (data.email || '').trim().toLowerCase();
  const cleanPassword = (data.password || '').trim();

  if (!cleanName) {
    return { success: false, error: 'Employee full name is required.' };
  }
  if (!cleanEmail) {
    return { success: false, error: 'Employee email is required.' };
  }
  if (!cleanPassword || cleanPassword.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }

  // Check email uniqueness
  const exists = employees.some((e) => e.email.toLowerCase() === cleanEmail);
  if (exists) {
    return { success: false, error: `An employee with email "${cleanEmail}" already exists.` };
  }

  // Derive role and permissions
  const roleId = data.role || 'employee';
  const roleObj = SYSTEM_ROLES.find((r) => r.id === roleId) || SYSTEM_ROLES[SYSTEM_ROLES.length - 1];
  
  // Custom permissions from form, falling back to preset defaults
  const permissions = data.permissions && Object.keys(data.permissions).length > 0
    ? { ...(DEFAULT_ROLE_PERMISSIONS[roleId] || DEFAULT_ROLE_PERMISSIONS.employee), ...data.permissions }
    : (DEFAULT_ROLE_PERMISSIONS[roleId] || DEFAULT_ROLE_PERMISSIONS.employee);

  const finalGroupIds = computeGroupIds(permissions);

  let odooUserId = null;
  let odooEmployeeId = null;

  // Direct Odoo 14 backend provisioning
  try {
    const odooUserRes = await fetch('/web/dataset/call_kw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        jsonrpc: '2.0',
        params: {
          model: 'res.users',
          method: 'create',
          args: [{
            name: cleanName,
            login: cleanEmail,
            password: cleanPassword,
            groups_id: [[6, 0, finalGroupIds]],
          }],
          kwargs: {},
        },
      }),
    });
    const odooUserData = await odooUserRes.json();
    if (odooUserData.result) {
      odooUserId = odooUserData.result;

      // Create linked hr.employee record in Odoo
      const empRes = await fetch('/web/dataset/call_kw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          jsonrpc: '2.0',
          params: {
            model: 'hr.employee',
            method: 'create',
            args: [{
              name: cleanName,
              work_email: cleanEmail,
              job_title: data.job_title || roleObj.label,
              user_id: odooUserId,
              work_phone: data.workMobile || '',
            }],
            kwargs: {},
          },
        }),
      });
      const empData = await empRes.json();
      if (empData.result) {
        odooEmployeeId = empData.result;
      }
    }
  } catch (e) {
    console.warn('Odoo backend creation fallback to local:', e);
  }

  const nextId = odooUserId || Math.max(...employees.map((e) => Number(e.id) || 0), 100) + 1;
  const nextEmpId = odooEmployeeId || Math.max(...employees.map((e) => Number(e.employee_id) || 0), 10) + 1;
  const username = cleanEmail.split('@')[0] || `user.${nextId}`;
  const initials = cleanName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'EP';

  const newEmployee = {
    id: nextId,
    employee_id: nextEmpId,
    name: cleanName,
    username,
    email: cleanEmail,
    role: roleId,
    roleLabel: data.roleLabel || roleObj.label,
    badge_id: data.badge_id || `6APX-774${String(nextId).slice(-2)}`,
    job_title: data.job_title || roleObj.label,
    department: data.department || roleObj.department || DEPARTMENTS[0],
    workMobile: data.workMobile || '',
    workPhone: data.workPhone || '',
    workingType: data.workingType || 'Full-Time Hybrid',
    standard_hours: data.standard_hours || '09:00 - 18:00 IST',
    location: data.location || 'Ahmedabad HQ',
    node: data.node || 'HQ-EMEA-01',
    status: data.status || 'Active',
    manager: data.manager || 'Aryan Patel',
    avatar_initials: initials,
    photo: data.photo || '',
    defaultPassword: cleanPassword,
    permissions,
    groupIds: finalGroupIds,
    joinedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
  };

  // 1. Save password to credentials store for instant portal authentication
  const passwords = getCustomPasswords();
  passwords[cleanEmail] = cleanPassword;
  saveCustomPasswords(passwords);

  // 2. Add to employee registry
  const updatedList = [newEmployee, ...employees];
  saveAllEmployees(updatedList);

  return { success: true, employee: newEmployee };
}

// Super Admin / HR: Update all fields of an employee including email, role, and granular permissions
export async function updateEmployee(id, updatedData) {
  const employees = getAllEmployees();
  const index = employees.findIndex((e) => String(e.id) === String(id));

  if (index === -1) {
    return { success: false, error: 'Employee not found.' };
  }

  const existing = employees[index];
  const oldEmail = existing.email.toLowerCase();
  const newEmail = (updatedData.email || existing.email).trim().toLowerCase();

  // If email is changing, verify uniqueness
  if (newEmail !== oldEmail) {
    const emailConflict = employees.some((e) => String(e.id) !== String(id) && e.email.toLowerCase() === newEmail);
    if (emailConflict) {
      return { success: false, error: `Email address "${newEmail}" is already assigned to another employee.` };
    }
  }

  const roleId = updatedData.role || existing.role;
  const roleObj = SYSTEM_ROLES.find((r) => r.id === roleId) || SYSTEM_ROLES[SYSTEM_ROLES.length - 1];

  // Merge updated permissions or preserve existing
  const permissions = updatedData.permissions
    ? { ...(existing.permissions || DEFAULT_ROLE_PERMISSIONS[roleId] || {}), ...updatedData.permissions }
    : (existing.permissions || DEFAULT_ROLE_PERMISSIONS[roleId] || DEFAULT_ROLE_PERMISSIONS.employee);

  const finalGroupIds = computeGroupIds(permissions);

  // Sync to live Odoo backend if user exists
  if (existing.id && typeof existing.id === 'number') {
    try {
      const userPayload = {
        name: updatedData.name || existing.name,
        login: newEmail,
        groups_id: [[6, 0, finalGroupIds]],
      };
      if (updatedData.password && updatedData.password.trim()) {
        userPayload.password = updatedData.password.trim();
      }

      await fetch('/web/dataset/call_kw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          jsonrpc: '2.0',
          params: {
            model: 'res.users',
            method: 'write',
            args: [[existing.id], userPayload],
            kwargs: {},
          },
        }),
      });

      if (existing.employee_id) {
        await fetch('/web/dataset/call_kw', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            jsonrpc: '2.0',
            params: {
              model: 'hr.employee',
              method: 'write',
              args: [[existing.employee_id], {
                name: updatedData.name || existing.name,
                work_email: newEmail,
                job_title: updatedData.job_title || existing.job_title,
                work_phone: updatedData.workMobile || existing.workMobile || '',
              }],
              kwargs: {},
            },
          }),
        });
      }
    } catch (e) {
      console.warn('Odoo backend update fallback to local:', e);
    }
  }

  const initials = (updatedData.name || existing.name)
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'EP';

  const merged = {
    ...existing,
    ...updatedData,
    id: existing.id,
    employee_id: existing.employee_id,
    email: newEmail,
    role: roleId,
    roleLabel: updatedData.roleLabel || roleObj.label,
    avatar_initials: initials,
    permissions,
    groupIds: finalGroupIds,
  };

  // If a new password is provided, save it directly to authentication credentials
  const passwords = getCustomPasswords();
  if (updatedData.password && updatedData.password.trim()) {
    const cleanPassword = updatedData.password.trim();
    merged.defaultPassword = cleanPassword;
    passwords[newEmail] = cleanPassword;
  } else if (newEmail !== oldEmail && passwords[oldEmail]) {
    passwords[newEmail] = passwords[oldEmail];
    delete passwords[oldEmail];
  }
  saveCustomPasswords(passwords);

  employees[index] = merged;
  saveAllEmployees(employees);

  return { success: true, employee: merged };
}

// Super Admin: Reset or change an employee's password directly
export function changeEmployeePassword(id, newPassword) {
  const cleanPass = (newPassword || '').trim();
  if (!cleanPass || cleanPass.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }

  const employees = getAllEmployees();
  const emp = employees.find((e) => String(e.id) === String(id));
  if (!emp) {
    return { success: false, error: 'Employee not found.' };
  }

  // Sync to live Odoo backend
  if (emp.id && typeof emp.id === 'number') {
    try {
      fetch('/web/dataset/call_kw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          jsonrpc: '2.0',
          params: {
            model: 'res.users',
            method: 'write',
            args: [[emp.id], { password: cleanPass }],
            kwargs: {},
          },
        }),
      }).catch(() => {});
    } catch {
      // ignore
    }
  }

  // Update password store
  const passwords = getCustomPasswords();
  passwords[emp.email.toLowerCase()] = cleanPass;
  saveCustomPasswords(passwords);

  // Update defaultPassword on record
  emp.defaultPassword = cleanPass;
  saveAllEmployees(employees);

  return { success: true, message: `Password for ${emp.name} (${emp.email}) updated successfully.` };
}

// Super Admin: Toggle Employee Active/Inactive Status
export function toggleEmployeeStatus(id) {
  const employees = getAllEmployees();
  const emp = employees.find((e) => String(e.id) === String(id));
  if (!emp) {
    return { success: false, error: 'Employee not found.' };
  }
  emp.status = emp.status === 'Active' ? 'Inactive' : 'Active';
  saveAllEmployees(employees);
  return { success: true, employee: emp };
}

// Super Admin: Delete / Remove an employee
export function deleteEmployee(id) {
  const employees = getAllEmployees();
  const filtered = employees.filter((e) => String(e.id) !== String(id));
  if (filtered.length === employees.length) {
    return { success: false, error: 'Employee not found.' };
  }
  saveAllEmployees(filtered);
  return { success: true, message: 'Employee removed from registry.' };
}

// Super Admin: Telemetry Metrics Calculation
export function getSuperAdminMetrics() {
  const employees = getAllEmployees();
  const total = employees.length;

  const roleCounts = employees.reduce((acc, emp) => {
    const r = emp.role || 'employee';
    acc[r] = (acc[r] || 0) + 1;
    return acc;
  }, {});

  const deptCounts = employees.reduce((acc, emp) => {
    const d = emp.department || 'Other';
    acc[d] = (acc[d] || 0) + 1;
    return acc;
  }, {});

  const activeCount = employees.filter((e) => (e.status || 'Active') === 'Active').length;

  return {
    totalEmployees: total,
    activeEmployees: activeCount,
    superAdmins: roleCounts.super_admin || 0,
    hrAdmins: (roleCounts.super_hr || 0) + (roleCounts.hr_admin || 0) + (roleCounts.hr_manager || 0) + (roleCounts.hr_officer || 0),
    itAdmins: (roleCounts.it_admin || 0) + (roleCounts.it_officer || 0),
    managers: (roleCounts.project_manager || 0) + (roleCounts.team_lead || 0),
    standardEmployees: roleCounts.employee || 0,
    departmentBreakdown: deptCounts,
  };
}

// =========================================================================
// ONBOARDING & OFFBOARDING LIFECYCLE MANAGEMENT
// =========================================================================

export const ONBOARDING_STORAGE_KEY = 'latitude_onboarding_records';
export const OFFBOARDING_STORAGE_KEY = 'latitude_offboarding_records';
export const INVENTORY_STORAGE_KEY = 'latitude_it_inventory_records';

export const DEFAULT_INVENTORY_ITEMS = [
  {
    id: 'INV-LAP-001',
    name: 'MacBook Pro 16" M2 Pro (32GB RAM / 512GB SSD)',
    category: 'Laptop',
    serialNumber: 'MBP-M2-9921',
    condition: 'Excellent',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Storage Rack A1',
    specifications: 'Apple M2 Pro 12-Core, 32GB Unified Memory, 512GB NVMe SSD, Space Grey',
  },
  {
    id: 'INV-LAP-002',
    name: 'Dell XPS 15 9530 (i7-13700H / 32GB RAM / 1TB SSD)',
    category: 'Laptop',
    serialNumber: 'DELL-XPS-4431',
    condition: 'Brand New',
    status: 'assigned',
    assignedTo: { id: 3, name: 'Aryan Patel', email: 'aryan.p@latitudetechnolabs.org' },
    assignedDate: '2026-01-15',
    location: 'Workstation Bay 4B',
    specifications: 'Intel Core i7-13700H, 32GB DDR5, 1TB NVMe, RTX 4060, Platinum Silver',
  },
  {
    id: 'INV-LAP-003',
    name: 'Lenovo ThinkPad T14 Gen 4 (AMD Ryzen 7 PRO / 16GB RAM)',
    category: 'Laptop',
    serialNumber: 'LNV-TP-8871',
    condition: 'Good',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Storage Rack A2',
    specifications: 'AMD Ryzen 7 PRO 7840U, 16GB LPDDR5x, 512GB SSD, Thunder Black',
  },
  {
    id: 'INV-MOU-001',
    name: 'Logitech MX Master 3S Wireless Mouse',
    category: 'Mouse',
    serialNumber: 'LOGI-MX3S-102',
    condition: 'Excellent',
    status: 'assigned',
    assignedTo: { id: 3, name: 'Aryan Patel', email: 'aryan.p@latitudetechnolabs.org' },
    assignedDate: '2026-01-15',
    location: 'Workstation Bay 4B',
    specifications: '8K DPI Laser Sensor, Quiet Clicks, MagSpeed Electromagnetic Scrolling, Bluetooth/Bolt',
  },
  {
    id: 'INV-MOU-002',
    name: 'Logitech MX Master 3S Wireless Mouse (Pale Grey)',
    category: 'Mouse',
    serialNumber: 'LOGI-MX3S-105',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Shelf B3',
    specifications: '8K DPI Laser Sensor, Quiet Clicks, Bluetooth/Bolt Receiver',
  },
  {
    id: 'INV-MOU-003',
    name: 'Dell Premier Rechargeable Wireless Mouse MS7421W',
    category: 'Mouse',
    serialNumber: 'DELL-MS-553',
    condition: 'Good',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Shelf B3',
    specifications: '4000 DPI, 2.4GHz & Dual Bluetooth 5.0, Titan Gray',
  },
  {
    id: 'INV-KEY-001',
    name: 'Keychron K2 Wireless Mechanical Keyboard (Gateron Brown)',
    category: 'Keyboard',
    serialNumber: 'KCR-K2-882',
    condition: 'Excellent',
    status: 'assigned',
    assignedTo: { id: 3, name: 'Aryan Patel', email: 'aryan.p@latitudetechnolabs.org' },
    assignedDate: '2026-01-15',
    location: 'Workstation Bay 4B',
    specifications: '75% Compact Layout, RGB Backlit, Bluetooth 5.1 & Type-C, Mac/Windows Layout',
  },
  {
    id: 'INV-KEY-002',
    name: 'Logitech MX Keys Advanced Wireless Illuminated Keyboard',
    category: 'Keyboard',
    serialNumber: 'LOGI-MXK-771',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Shelf C1',
    specifications: 'Spherical Dished Keys, Smart Illumination, USB-C Rechargeable, Graphite',
  },
  {
    id: 'INV-RAM-001',
    name: 'Kingston FURY Impact 32GB DDR5 5600MHz SODIMM Module',
    category: 'RAM',
    serialNumber: 'KNG-DDR5-32G-01',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'Secure Anti-Static Storage Locker',
    specifications: '32GB DDR5 5600MHz CL40 SODIMM Laptop RAM (Single Pack)',
  },
  {
    id: 'INV-RAM-002',
    name: 'Crucial 16GB DDR4 3200MHz SODIMM Module',
    category: 'RAM',
    serialNumber: 'CRU-DDR4-16G-08',
    condition: 'Good',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'Secure Anti-Static Storage Locker',
    specifications: '16GB DDR4 3200MHz CL22 SODIMM Laptop Memory Module',
  },
  {
    id: 'INV-MON-001',
    name: 'Dell UltraSharp 27" 4K USB-C Hub Monitor (U2723QE)',
    category: 'Monitor',
    serialNumber: 'DELL-U2723-901',
    condition: 'Brand New',
    status: 'assigned',
    assignedTo: { id: 3, name: 'Aryan Patel', email: 'aryan.p@latitudetechnolabs.org' },
    assignedDate: '2026-01-15',
    location: 'Workstation Bay 4B',
    specifications: 'IPS Black Technology, 4K UHD 3840x2160, 90W Power Delivery, RJ45 Ethernet',
  },
  {
    id: 'INV-MON-002',
    name: 'LG 27" UltraFine 4K UHD Ergo Monitor (27UN880-B)',
    category: 'Monitor',
    serialNumber: 'LG-27UN-334',
    condition: 'Excellent',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Display Depot D2',
    specifications: 'IPS 4K UHD, HDR10, Ergo Stand with C-Clamp, USB-C with 60W PD',
  },
  {
    id: 'INV-ACC-001',
    name: 'Anker PowerExpand 8-in-1 USB-C PD Media Hub',
    category: 'Accessory',
    serialNumber: 'ANK-HUB8-552',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Cable & Dock Bin',
    specifications: '85W Pass-Through Charging, 4K HDMI, 1Gbps Ethernet, SD Card Slot',
  },
];

const DEFAULT_ONBOARDING_RECORDS = [
  {
    id: 'ONB-2026-001',
    employeeId: 101,
    employeeName: 'Aarav Sharma',
    email: 'aarav.sharma@latitudetechnolabs.org',
    jobTitle: 'Fullstack Software Engineer',
    department: 'Engineering & Cloud Systems',
    joiningDate: '2026-11-20',
    status: 'in_progress', // 'email_sent' | 'in_progress' | 'submitted' | 'completed'
    completionPercent: 50,
    temporaryPassword: 'Welcome@2026',
    emailSent: true,
    emailSentDate: '2026-11-20',
    notes: 'New hire for Backend team. Basic info seeded by HR; awaiting document uploads.',
    hardwareAssets: [
      { id: 'INV-LAP-003', name: 'Lenovo ThinkPad T14 Gen 4', category: 'Laptop' },
      { id: 'INV-MOU-003', name: 'Dell Premier Rechargeable Wireless Mouse', category: 'Mouse' },
    ],
    sections: {
      basicInfo: true,
      personal: true,
      emergency: false,
      bankPf: false,
      identityDocs: true,
      academicDocs: false,
    },
  },
  {
    id: 'ONB-2026-002',
    employeeId: 102,
    employeeName: 'Priya Sharma',
    email: 'priya.sharma@latitudetechnolabs.org',
    jobTitle: 'HR Executive & Talent Partner',
    department: 'Human Resources (HR)',
    joiningDate: '2026-11-15',
    status: 'completed',
    completionPercent: 100,
    temporaryPassword: 'Welcome@2026',
    emailSent: true,
    emailSentDate: '2026-11-15',
    notes: 'Profile fully filled by employee and verified by HR Operations.',
    hardwareAssets: [
      { id: 'INV-LAP-001', name: 'MacBook Pro 16" M2 Pro', category: 'Laptop' },
      { id: 'INV-KEY-002', name: 'Logitech MX Keys', category: 'Keyboard' },
      { id: 'INV-MOU-002', name: 'Logitech MX Master 3S', category: 'Mouse' },
    ],
    sections: {
      basicInfo: true,
      personal: true,
      emergency: true,
      bankPf: true,
      identityDocs: true,
      academicDocs: true,
    },
  },
];

const DEFAULT_OFFBOARDING_RECORDS = [
  {
    id: 'OFF-2026-001',
    employeeId: 104,
    employeeName: 'Rohan Dave',
    email: 'rohan.dave@latitudetechnolabs.org',
    jobTitle: 'Lead Flutter & Cross-Platform Developer',
    department: 'Engineering & Cloud Systems',
    type: 'resignation', // 'resignation' | 'termination'
    noticeDate: '2026-11-01',
    lastWorkingDay: '2026-12-15',
    status: 'in_clearance', // 'initiated' | 'in_clearance' | 'completed'
    reason: 'Pursuing higher studies and career advancement.',
    handoverPerson: 'Mobile Team Lead',
    systemAccessRevoked: false,
    assets: [
      { id: 'a1', name: 'MacBook Pro M2 (16GB)', returned: true },
      { id: 'a2', name: 'Apple 96W USB-C Charger', returned: true },
      { id: 'a3', name: 'Dell 27" 4K Monitor', returned: false },
      { id: 'a4', name: 'Office RFID Access Pass', returned: false },
    ],
    clearances: {
      it: { status: 'in_progress', clearedBy: 'IT Admin', notes: 'GitHub and VPN release scheduled for LWD' },
      finance: { status: 'pending', clearedBy: '', notes: 'Gratuity & leave encashment calculations underway' },
      hr: { status: 'cleared', clearedBy: 'HR Admin', notes: 'Exit interview completed on Nov 18' },
      teamLead: { status: 'cleared', clearedBy: 'Team Lead', notes: 'Flutter codebase handover verified' },
    },
  },
  {
    id: 'OFF-2026-002',
    employeeId: 105,
    employeeName: 'Vikram Patel',
    email: 'vikram.patel@latitudetechnolabs.org',
    jobTitle: 'DevOps & Systems Engineer',
    department: 'Engineering & Cloud Systems',
    type: 'termination',
    noticeDate: '2026-11-10',
    lastWorkingDay: '2026-11-10',
    status: 'completed',
    reason: 'Contract termination due to restructuring.',
    handoverPerson: 'DevOps Lead',
    systemAccessRevoked: true,
    assets: [
      { id: 'a1', name: 'Dell Precision 5570', returned: true },
      { id: 'a2', name: 'Charger & Docking Station', returned: true },
      { id: 'a3', name: 'YubiKey Hardware 2FA', returned: true },
      { id: 'a4', name: 'Office Access Card', returned: true },
    ],
    clearances: {
      it: { status: 'cleared', clearedBy: 'IT Admin', notes: 'AWS IAM & VPN accounts deactivated' },
      finance: { status: 'cleared', clearedBy: 'Accounts Lead', notes: 'Full & final settlement transferred' },
      hr: { status: 'cleared', clearedBy: 'HR Admin', notes: 'Relieving letter & experience certificate issued' },
      teamLead: { status: 'cleared', clearedBy: 'Engineering Lead', notes: 'Terraform pipelines handed over' },
    },
  },
];

export function getOnboardingRecords() {
  try {
    const raw = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Could not read onboarding records from storage:', e);
  }
  localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(DEFAULT_ONBOARDING_RECORDS));
  return DEFAULT_ONBOARDING_RECORDS;
}

export function saveOnboardingRecords(records) {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(records));
  } catch (e) {
    console.warn('Could not save onboarding records:', e);
  }
}

export function createOnboardingRecord(data) {
  const records = getOnboardingRecords();
  const nextId = `ONB-2026-${String(records.length + 1).padStart(3, '0')}`;
  const newRecord = {
    id: nextId,
    employeeId: data.employeeId || null,
    employeeName: data.employeeName,
    email: data.email,
    jobTitle: data.jobTitle,
    department: data.department,
    joiningDate: data.joiningDate || new Date().toISOString().split('T')[0],
    status: 'email_sent',
    completionPercent: 25,
    temporaryPassword: data.temporaryPassword || 'Welcome@2026',
    emailSent: true,
    emailSentDate: new Date().toISOString().split('T')[0],
    notes: data.notes || 'Onboarding initiated by HR.',
    hardwareAssets: data.hardwareAssets || [],
    sections: {
      basicInfo: true,
      personal: false,
      emergency: false,
      bankPf: false,
      identityDocs: false,
      academicDocs: false,
    },
  };
  const updated = [newRecord, ...records];
  saveOnboardingRecords(updated);

  // If hardware assets were assigned during onboarding, automatically update IT inventory
  if (Array.isArray(data.hardwareAssets) && data.hardwareAssets.length > 0) {
    data.hardwareAssets.forEach((hw) => {
      if (hw.id) {
        assignInventoryItem(hw.id, {
          id: data.employeeId || null,
          name: data.employeeName,
          email: data.email,
        });
      }
    });
  }

  return newRecord;
}

// =========================================================================
// IT INVENTORY & OFFICE HARDWARE PRODUCT MANAGEMENT
// =========================================================================

export function getInventoryItems() {
  try {
    const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Could not read inventory records from storage:', e);
  }
  localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(DEFAULT_INVENTORY_ITEMS));
  return DEFAULT_INVENTORY_ITEMS;
}

export function saveInventoryItems(items) {
  try {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.warn('Could not save inventory records:', e);
  }
}

export function createInventoryItem(data) {
  const items = getInventoryItems();
  const catPrefix = (data.category || 'GEN').slice(0, 3).toUpperCase();
  const nextId = `INV-${catPrefix}-${String(items.length + 1).padStart(3, '0')}`;
  const newItem = {
    id: nextId,
    name: data.name,
    category: data.category || 'Laptop',
    serialNumber: data.serialNumber || `SN-${Date.now().toString().slice(-6)}`,
    condition: data.condition || 'Brand New',
    status: data.status || 'in_stock',
    assignedTo: data.assignedTo || null,
    assignedDate: data.assignedTo ? new Date().toISOString().split('T')[0] : null,
    location: data.location || 'IT Storage Depot',
    specifications: data.specifications || 'Standard office product configuration',
  };
  const updated = [newItem, ...items];
  saveInventoryItems(updated);
  return newItem;
}

export function updateInventoryItem(id, updates) {
  const items = getInventoryItems();
  const updated = items.map((it) => (it.id === id ? { ...it, ...updates } : it));
  saveInventoryItems(updated);
  return updated.find((it) => it.id === id);
}

export function deleteInventoryItem(id) {
  const items = getInventoryItems();
  const updated = items.filter((it) => it.id !== id);
  saveInventoryItems(updated);
  return true;
}

export function assignInventoryItem(itemId, employee) {
  const items = getInventoryItems();
  const today = new Date().toISOString().split('T')[0];
  const updated = items.map((it) => {
    if (it.id === itemId) {
      return {
        ...it,
        status: 'assigned',
        assignedTo: {
          id: employee.id || null,
          name: employee.name,
          email: employee.email,
        },
        assignedDate: today,
      };
    }
    return it;
  });
  saveInventoryItems(updated);
  return updated.find((it) => it.id === itemId);
}

export function returnInventoryItem(itemId) {
  const items = getInventoryItems();
  const updated = items.map((it) => {
    if (it.id === itemId) {
      return {
        ...it,
        status: 'in_stock',
        assignedTo: null,
        assignedDate: null,
      };
    }
    return it;
  });
  saveInventoryItems(updated);
  return updated.find((it) => it.id === itemId);
}

export function updateOnboardingRecord(id, updates) {
  const records = getOnboardingRecords();
  const updated = records.map((r) => (r.id === id ? { ...r, ...updates } : r));
  saveOnboardingRecords(updated);
  return updated.find((r) => r.id === id);
}

export function getOffboardingRecords() {
  try {
    const raw = localStorage.getItem(OFFBOARDING_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Could not read offboarding records from storage:', e);
  }
  localStorage.setItem(OFFBOARDING_STORAGE_KEY, JSON.stringify(DEFAULT_OFFBOARDING_RECORDS));
  return DEFAULT_OFFBOARDING_RECORDS;
}

export function saveOffboardingRecords(records) {
  try {
    localStorage.setItem(OFFBOARDING_STORAGE_KEY, JSON.stringify(records));
  } catch (e) {
    console.warn('Could not save offboarding records:', e);
  }
}

export function createOffboardingRecord(data) {
  const records = getOffboardingRecords();
  const nextId = `OFF-2026-${String(records.length + 1).padStart(3, '0')}`;
  const newRecord = {
    id: nextId,
    employeeId: data.employeeId,
    employeeName: data.employeeName,
    email: data.email,
    jobTitle: data.jobTitle,
    department: data.department,
    type: data.type || 'resignation',
    noticeDate: data.noticeDate || new Date().toISOString().split('T')[0],
    lastWorkingDay: data.lastWorkingDay || new Date().toISOString().split('T')[0],
    status: data.immediateDeactivate ? 'completed' : 'in_clearance',
    reason: data.reason || '',
    handoverPerson: data.handoverPerson || 'Assigned Lead',
    systemAccessRevoked: Boolean(data.immediateDeactivate),
    assets: data.assets || [
      { id: 'a1', name: 'Company Laptop & Charger', returned: false },
      { id: 'a2', name: 'External Monitor & Accessories', returned: false },
      { id: 'a3', name: 'Office ID Badge & RFID Card', returned: false },
      { id: 'a4', name: 'Company SIM / Hardware Tokens', returned: false },
    ],
    clearances: {
      it: { status: data.immediateDeactivate ? 'cleared' : 'pending', clearedBy: '', notes: '' },
      finance: { status: 'pending', clearedBy: '', notes: '' },
      hr: { status: 'in_progress', clearedBy: 'HR Admin', notes: 'Exit interview initiated' },
      teamLead: { status: 'pending', clearedBy: '', notes: '' },
    },
  };
  const updated = [newRecord, ...records];
  saveOffboardingRecords(updated);
  return newRecord;
}

export function updateOffboardingRecord(id, updates) {
  const records = getOffboardingRecords();
  const updated = records.map((r) => (r.id === id ? { ...r, ...updates } : r));
  saveOffboardingRecords(updated);
  return updated.find((r) => r.id === id);
}

// Deactivate employee account both locally and in live Odoo 14 backend
export async function deactivateEmployeeInOdoo(employeeId, userId) {
  try {
    if (userId) {
      await callOdooKw('res.users', 'write', [[userId], { active: false }]);
    }
  } catch (e) {
    console.warn('Odoo user deactivation warning:', e);
  }

  try {
    if (employeeId) {
      await callOdooKw('hr.employee', 'write', [[employeeId], { active: false }]);
    }
  } catch (e) {
    console.warn('Odoo employee deactivation warning:', e);
  }

  // Update local employee registry
  const employees = getAllEmployees();
  const updated = employees.map((emp) => {
    if (String(emp.id) === String(userId) || String(emp.employee_id) === String(employeeId)) {
      return { ...emp, status: 'Inactive' };
    }
    return emp;
  });
  saveAllEmployees(updated);
  return true;
}
