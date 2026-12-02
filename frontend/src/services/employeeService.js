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
    color: 'orange',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    description: 'Unrestricted master authority across all portal modules, users, and security settings',
  },
  {
    id: 'cto',
    label: 'Chief Technology Officer (CTO)',
    category: 'Executive Governance',
    department: 'Engineering & Technology',
    color: 'orange',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    description: 'Executive technology leader with overarching engineering, infrastructure, and technical oversight',
  },

  // HR Hierarchy (HR Administrator and HR Officer)
  {
    id: 'hr_admin',
    label: 'HR Administrator',
    category: 'People Operations',
    department: 'HR',
    color: 'orange',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    description: 'Top HR authority: Full employee management, PMS review cycles, leave policies, and office polls',
  },
  {
    id: 'hr_officer',
    label: 'HR Officer',
    category: 'People Operations',
    department: 'HR',
    color: 'orange',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    description: 'Employee profile onboarding, attendance verification, and leave inquiries',
  },

  // IT & Infrastructure Hierarchy
  {
    id: 'it_admin',
    label: 'IT Administrator',
    category: 'Infrastructure',
    department: 'Infrastructure Operations',
    color: 'orange',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    description: 'Hardware equipment manager, server issue resolver, and infrastructure tickets admin',
  },
  {
    id: 'it_officer',
    label: 'IT Support Officer',
    category: 'Infrastructure',
    department: 'Infrastructure Operations',
    color: 'orange',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    description: 'Hardware diagnostics, helpdesk ticket assignment, and office tech support',
  },
  {
    id: 'devops',
    label: 'DevOps & Cloud Engineer',
    category: 'Infrastructure',
    department: 'Cloud Infrastructure',
    color: 'orange',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    description: 'CI/CD pipeline monitoring, cloud infrastructure automation, and technical systems health',
  },

  // Squad Leadership & Project Hierarchy
  {
    id: 'project_manager',
    label: 'Project Manager',
    category: 'Squad Leadership',
    department: 'Engineering & Cloud Systems',
    color: 'orange',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    description: 'Project workspace administrator, analytic timesheets sign-off, and squad evaluations',
  },
  {
    id: 'team_lead',
    label: 'Team Lead (TL)',
    category: 'Squad Leadership',
    department: 'Engineering & Cloud Systems',
    color: 'orange',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    description: 'Squad tasks management, timesheet approver, and peer reviewer',
  },

  // Core Contributor
  {
    id: 'employee',
    label: 'Standard Employee',
    category: 'Core Contributor',
    department: 'Engineering & Cloud Systems',
    color: 'orange',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    description: 'Employee self-service: Attendance check-in/out, personal leave requests, and timesheets',
  },
];

export const DEPARTMENTS = [
  'PHP',
  'React.js',
  'App Development',
  'SEO',
  'HR',
  'Sales',
  'Business Development',
  'Business Analytics',
  'Engineering & Cloud Systems',
  'Infrastructure Operations',
  'Quality Assurance',
  'Product & UI/UX Design',
];

const CUSTOM_DEPARTMENTS_KEY = 'latitude_custom_departments';

export function getAvailableDepartments(extraNames = []) {
  let saved = [];
  try {
    const raw = localStorage.getItem(CUSTOM_DEPARTMENTS_KEY);
    if (raw) saved = JSON.parse(raw) || [];
  } catch {
    saved = [];
  }
  const merged = [...DEPARTMENTS, ...saved, ...extraNames]
    .map((d) => (typeof d === 'string' ? d.trim() : d?.name?.trim()))
    .filter(Boolean);
  return Array.from(new Set(merged));
}

export function saveCustomDepartment(name) {
  const clean = (name || '').trim();
  if (!clean) return;
  const existing = getAvailableDepartments();
  if (existing.some((d) => d.toLowerCase() === clean.toLowerCase())) return;
  try {
    const raw = localStorage.getItem(CUSTOM_DEPARTMENTS_KEY);
    const saved = raw ? JSON.parse(raw) || [] : [];
    localStorage.setItem(CUSTOM_DEPARTMENTS_KEY, JSON.stringify([...saved, clean]));
  } catch {
    // ignore storage errors
  }
}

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
  cto: {
    employees: 'admin',
    time_off: 'all_approver',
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
    appraisal: 'super_admin',
    projects: 'none',
    timesheets: 'approver',
    it_tickets: 'none',
    equipment: 'none',
    voting: 'admin',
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
  devops: {
    employees: 'none',
    time_off: 'none',
    attendances: 'manual',
    appraisal: 'employee',
    projects: 'admin',
    timesheets: 'own',
    it_tickets: 'admin',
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

// Default 10 Clean Enterprise Employees Matching Enterprise Roles
export const DEFAULT_ENTERPRISE_EMPLOYEES = [
  {
    id: 1,
    employee_id: 1,
    name: 'Aryan Patel',
    username: 'ceo',
    email: 'ceo@gmail.com',
    role: 'super_admin',
    roleLabel: 'CEO (Super Admin)',
    badge_id: 'CEO-0001',
    job_title: 'Chief Executive Officer & Super Admin',
    department: 'Executive Management',
    standard_hours: '09:00 - 18:00 IST',
    location: 'Ahmedabad HQ',
    node: 'HQ-EMEA-01',
    status: 'Active',
    avatar_initials: 'AP',
    permissions: DEFAULT_ROLE_PERMISSIONS.super_admin,
  },
  {
    id: 2,
    employee_id: 2,
    name: 'Vikram Malhotra',
    username: 'cto',
    email: 'cto@gmail.com',
    role: 'cto',
    roleLabel: 'Chief Technology Officer',
    badge_id: 'CTO-0002',
    job_title: 'Chief Technology Officer',
    department: 'Engineering & Technology',
    standard_hours: '09:00 - 18:00 IST',
    location: 'Ahmedabad HQ',
    node: 'HQ-EMEA-01',
    status: 'Active',
    avatar_initials: 'VM',
    permissions: DEFAULT_ROLE_PERMISSIONS.cto,
  },
  {
    id: 3,
    employee_id: 3,
    name: 'Rohan Verma',
    username: 'devops',
    email: 'devops@gmail.com',
    role: 'devops',
    roleLabel: 'DevOps Engineer',
    badge_id: 'DEV-0003',
    job_title: 'Senior DevOps & Cloud Engineer',
    department: 'Cloud Infrastructure',
    standard_hours: '09:00 - 18:00 IST',
    location: 'Ahmedabad HQ',
    node: 'HQ-EMEA-01',
    status: 'Active',
    avatar_initials: 'RV',
    permissions: DEFAULT_ROLE_PERMISSIONS.devops,
  },
  {
    id: 4,
    employee_id: 4,
    name: 'Priya Sharma',
    username: 'hr.admin',
    email: 'hr.admin@gmail.com',
    role: 'hr_admin',
    roleLabel: 'HR Administrator',
    badge_id: 'HRA-0004',
    job_title: 'Human Resources Director',
    department: 'Human Resources',
    standard_hours: '09:00 - 18:00 IST',
    location: 'Ahmedabad HQ',
    node: 'HQ-EMEA-01',
    status: 'Active',
    avatar_initials: 'PS',
    permissions: DEFAULT_ROLE_PERMISSIONS.hr_admin,
  },
  {
    id: 5,
    employee_id: 5,
    name: 'Ananya Joshi',
    username: 'hr.officer',
    email: 'hr.officer@gmail.com',
    role: 'hr_officer',
    roleLabel: 'HR Officer',
    badge_id: 'HRO-0005',
    job_title: 'Human Resources Operations Officer',
    department: 'Human Resources',
    standard_hours: '09:00 - 18:00 IST',
    location: 'Ahmedabad HQ',
    node: 'HQ-EMEA-01',
    status: 'Active',
    avatar_initials: 'AJ',
    permissions: DEFAULT_ROLE_PERMISSIONS.hr_officer,
  },
  {
    id: 6,
    employee_id: 6,
    name: 'Hardik Shah',
    username: 'it.admin',
    email: 'it.admin@gmail.com',
    role: 'it_admin',
    roleLabel: 'IT Administrator',
    badge_id: 'ITA-0006',
    job_title: 'Lead Systems & Network Administrator',
    department: 'IT & Infrastructure',
    standard_hours: '09:00 - 18:00 IST',
    location: 'Ahmedabad HQ',
    node: 'HQ-EMEA-01',
    status: 'Active',
    avatar_initials: 'HS',
    permissions: DEFAULT_ROLE_PERMISSIONS.it_admin,
  },
  {
    id: 7,
    employee_id: 7,
    name: 'Kunal Mehta',
    username: 'it.officer',
    email: 'it.officer@gmail.com',
    role: 'it_officer',
    roleLabel: 'IT Officer',
    badge_id: 'ITO-0007',
    job_title: 'IT Support & Hardware Specialist',
    department: 'IT & Infrastructure',
    standard_hours: '09:00 - 18:00 IST',
    location: 'Ahmedabad HQ',
    node: 'HQ-EMEA-01',
    status: 'Active',
    avatar_initials: 'KM',
    permissions: DEFAULT_ROLE_PERMISSIONS.it_officer,
  },
  {
    id: 8,
    employee_id: 8,
    name: 'Sameer Khan',
    username: 'pm',
    email: 'pm@gmail.com',
    role: 'project_manager',
    roleLabel: 'Project Manager',
    badge_id: 'PM-0008',
    job_title: 'Senior Technical Project Manager',
    department: 'Project Management Office',
    standard_hours: '09:00 - 18:00 IST',
    location: 'Ahmedabad HQ',
    node: 'HQ-EMEA-01',
    status: 'Active',
    avatar_initials: 'SK',
    permissions: DEFAULT_ROLE_PERMISSIONS.project_manager,
  },
  {
    id: 9,
    employee_id: 9,
    name: 'Neha Gupta',
    username: 'teamlead',
    email: 'teamlead@gmail.com',
    role: 'team_lead',
    roleLabel: 'Team Leader',
    badge_id: 'TL-0009',
    job_title: 'Frontend Engineering Team Lead',
    department: 'Software Engineering',
    standard_hours: '09:00 - 18:00 IST',
    location: 'Ahmedabad HQ',
    node: 'HQ-EMEA-01',
    status: 'Active',
    avatar_initials: 'NG',
    permissions: DEFAULT_ROLE_PERMISSIONS.team_lead,
  },
  {
    id: 10,
    employee_id: 10,
    name: 'Rahul Desai',
    username: 'employee',
    email: 'employee@gmail.com',
    role: 'employee',
    roleLabel: 'Standard Employee',
    badge_id: 'EMP-0010',
    job_title: 'Full Stack Software Engineer',
    department: 'Software Engineering',
    standard_hours: '09:00 - 18:00 IST',
    location: 'Ahmedabad HQ',
    node: 'HQ-EMEA-01',
    status: 'Active',
    avatar_initials: 'RD',
    permissions: DEFAULT_ROLE_PERMISSIONS.employee,
  },
];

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
              e.name !== 'Super Admin Master' &&
              e.name !== 'Devin Vance'
          )
        : [];
      if (valid.length > 0) {
        if (Array.isArray(parsed) && valid.length !== parsed.length) {
          saveAllEmployees(valid);
        }
        return valid;
      }
    }
    saveAllEmployees(DEFAULT_ENTERPRISE_EMPLOYEES);
    return DEFAULT_ENTERPRISE_EMPLOYEES;
  } catch (e) {
    console.error('Failed to load employees from local storage', e);
    return DEFAULT_ENTERPRISE_EMPLOYEES;
  }
}

// Save complete employee directory
export function saveAllEmployees(employees) {
  try {
    localStorage.setItem(EMPLOYEES_STORAGE_KEY, JSON.stringify(employees));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('latitude_employees_updated', { detail: employees }));
    }
  } catch (e) {
    console.error('Failed to persist employees', e);
  }
}

// Determine whether an employee is currently employed at the company
export function isCurrentEmployee(emp) {
  if (!emp) return false;
  if (emp.employmentStatus === 'past' || emp.status === 'Inactive' || emp.active === false) {
    return false;
  }
  return true;
}

export function getCurrentEmployees(list = null) {
  const source = Array.isArray(list) ? list : getAllEmployees();
  return source.filter(isCurrentEmployee);
}

export function getPastEmployees(list = null) {
  const source = Array.isArray(list) ? list : getAllEmployees();
  return source.filter((emp) => !isCurrentEmployee(emp));
}

// Move an employee out of Current Employees and into Past Employees (preserving role & metadata)
export function markEmployeeAsOffboarded({
  employeeId,
  userId,
  email,
  name,
  jobTitle,
  department,
  role,
  roleLabel,
  leftDate,
  exitType = 'resignation',
  exitReason = '',
} = {}) {
  const employees = getAllEmployees();
  const cleanEmail = (email || '').toLowerCase().trim();
  const exitDt = leftDate || new Date().toISOString().split('T')[0];

  let found = false;
  const updated = employees.map((emp) => {
    const matchesUserId = userId !== undefined && userId !== null && String(emp.id) === String(userId);
    const matchesEmpId = employeeId !== undefined && employeeId !== null && (String(emp.employee_id) === String(employeeId) || String(emp.id) === String(employeeId));
    const matchesEmail = cleanEmail && (emp.email || emp.work_email || '').toLowerCase() === cleanEmail;

    if (matchesUserId || matchesEmpId || matchesEmail) {
      found = true;
      return {
        ...emp,
        status: 'Inactive',
        employmentStatus: 'past',
        active: false,
        leftDate: exitDt,
        exitType: exitType || emp.exitType || 'resignation',
        exitReason: exitReason || emp.exitReason || 'Offboarded by HR',
        offboardedAt: emp.offboardedAt || new Date().toISOString(),
      };
    }
    return emp;
  });

  if (!found && (name || cleanEmail || employeeId || userId)) {
    const fallbackRole = role || 'employee';
    const roleObj = SYSTEM_ROLES.find((r) => r.id === fallbackRole);
    const fallbackName = name || 'Former Employee';
    const initials = fallbackName
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'FE';

    updated.push({
      id: userId || employeeId || Date.now(),
      employee_id: employeeId || userId || Date.now(),
      name: fallbackName,
      username: cleanEmail ? cleanEmail.split('@')[0] : fallbackName.toLowerCase().replace(/\s+/g, '.'),
      email: email || `${fallbackName.toLowerCase().replace(/\s+/g, '.')}@latitudetechnolabs.org`,
      role: fallbackRole,
      roleLabel: roleLabel || roleObj?.label || jobTitle || 'Standard Employee',
      badge_id: `EMP-${employeeId || userId || 'PAST'}`,
      job_title: jobTitle || roleObj?.label || 'Employee',
      department: department || 'Latitude Techno Labs',
      status: 'Inactive',
      employmentStatus: 'past',
      active: false,
      leftDate: exitDt,
      exitType: exitType || 'resignation',
      exitReason: exitReason || 'Offboarded by HR',
      offboardedAt: new Date().toISOString(),
      avatar_initials: initials,
      permissions: DEFAULT_ROLE_PERMISSIONS[fallbackRole] || DEFAULT_ROLE_PERMISSIONS.employee,
    });
  }

  saveAllEmployees(updated);
  return updated;
}

// Live fetch from Odoo 14 backend hr.employee (includes archived/offboarded records via active_test: false)
export async function fetchEmployeesFromBackend() {
  const existingLocal = getAllEmployees();
  let offboardings = [];
  try {
    const rawOff = localStorage.getItem(OFFBOARDING_STORAGE_KEY);
    if (rawOff) offboardings = JSON.parse(rawOff) || [];
  } catch {
    offboardings = [];
  }

  try {
    const raw = await callOdooKw('hr.employee', 'search_read', [[]], {
      fields: ['id', 'name', 'work_email', 'job_title', 'department_id', 'user_id', 'parent_id', 'active', 'mobile_phone', 'work_phone', 'work_location'],
      order: 'name asc',
      context: { active_test: false },
    });
    if (Array.isArray(raw) && raw.length > 0) {
      const findLocalMatch = (emp) => {
        const uid = Array.isArray(emp.user_id) ? emp.user_id[0] : null;
        const emailLower = (emp.work_email || '').toLowerCase();
        return existingLocal.find(
          (l) =>
            String(l.employee_id) === String(emp.id) ||
            (uid && String(l.id) === String(uid)) ||
            (emailLower && (l.email || '').toLowerCase() === emailLower)
        );
      };

      const findOffboardingMatch = (emp) => {
        const uid = Array.isArray(emp.user_id) ? emp.user_id[0] : null;
        const emailLower = (emp.work_email || '').toLowerCase();
        return offboardings.find(
          (o) =>
            String(o.employeeId) === String(emp.id) ||
            (uid && String(o.employeeId) === String(uid)) ||
            (emailLower && (o.email || '').toLowerCase() === emailLower)
        );
      };

      const mapped = raw.map((emp) => {
        const localMatch = findLocalMatch(emp);
        const offbMatch = findOffboardingMatch(emp);
        const initials = (emp.name || 'EM')
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);
        const deptName = Array.isArray(emp.department_id)
          ? emp.department_id[1]
          : (localMatch?.department || 'Latitude Techno Labs');
        const empNameLower = (emp.name || '').toLowerCase();
        const empTitleLower = (emp.job_title || '').toLowerCase();
        const isSuper = empNameLower.includes('admin') || empNameLower.includes('aryan');
        const isHr = empNameLower.includes('hr');
        const isIt = empNameLower.includes('it ') || empNameLower === 'it administrator';
        const isPm =
          !isHr &&
          !isIt &&
          (empNameLower.includes('project manager') ||
            empNameLower.includes('porject manager') ||
            empTitleLower.includes('project manager'));
        const isTl =
          !isHr &&
          !isIt &&
          (empNameLower.includes('team lead') ||
            empTitleLower.includes('team lead') ||
            empTitleLower.includes('development lead'));
        const defaultRole = isSuper
          ? 'super_admin'
          : isHr
          ? 'hr_admin'
          : isIt
          ? 'it_admin'
          : isPm
          ? 'project_manager'
          : isTl
          ? 'team_lead'
          : 'employee';
        const role = localMatch?.role || defaultRole;
        const roleObj = SYSTEM_ROLES.find((r) => r.id === role);
        const roleLabel = localMatch?.roleLabel || roleObj?.label || (isSuper ? 'Super Admin' : isHr ? 'HR Administrator' : isIt ? 'IT Administrator' : (emp.job_title || 'Standard Employee'));

        const isPast =
          emp.active === false ||
          localMatch?.status === 'Inactive' ||
          localMatch?.employmentStatus === 'past' ||
          localMatch?.active === false ||
          Boolean(offbMatch);

        return {
          ...(localMatch || {}),
          id: emp.user_id ? emp.user_id[0] : (localMatch?.id || emp.id),
          employee_id: emp.id,
          name: emp.name,
          username: emp.work_email ? emp.work_email.split('@')[0] : (localMatch?.username || emp.name.toLowerCase().replace(/\s+/g, '.')),
          email: emp.work_email || localMatch?.email || `${emp.name.toLowerCase().replace(/\s+/g, '.')}@latitudetechnolabs.org`,
          role,
          roleLabel,
          badge_id: localMatch?.badge_id || `EMP-${emp.id}00`,
          job_title: emp.job_title || localMatch?.job_title || roleLabel,
          department: deptName,
          department_id: emp.department_id || localMatch?.department_id || null,
          workMobile: emp.mobile_phone || localMatch?.workMobile || '+91 98765 00000',
          workPhone: emp.work_phone || localMatch?.workPhone || '+91 79 4000 0000',
          workingType: localMatch?.workingType || 'Hybrid',
          standard_hours: localMatch?.standard_hours || '09:00 - 18:00 IST',
          location: emp.work_location || localMatch?.location || 'Ahmedabad HQ',
          node: localMatch?.node || 'HQ-EMEA-01',
          active: !isPast,
          status: isPast ? 'Inactive' : (localMatch?.status && localMatch.status !== 'Inactive' ? localMatch.status : 'Active'),
          employmentStatus: isPast ? 'past' : 'current',
          leftDate: isPast ? (offbMatch?.lastWorkingDay || localMatch?.leftDate || new Date().toISOString().split('T')[0]) : null,
          exitType: isPast ? (offbMatch?.type || localMatch?.exitType || 'resignation') : null,
          exitReason: isPast ? (offbMatch?.reason || localMatch?.exitReason || '') : '',
          managerId: Array.isArray(emp.parent_id) ? emp.parent_id[0] : (localMatch?.managerId || null),
          manager: Array.isArray(emp.parent_id) ? emp.parent_id[1] : (localMatch?.manager || 'Leadership Board'),
          avatar_initials: localMatch?.avatar_initials || initials,
          permissions: localMatch?.permissions || DEFAULT_ROLE_PERMISSIONS[role] || DEFAULT_ROLE_PERMISSIONS.employee,
        };
      });

      // Preserve any locally tracked employees (especially past/offboarded ones) not returned by Odoo
      const seenKeys = new Set(
        mapped.flatMap((m) => [
          m.employee_id ? `emp:${m.employee_id}` : null,
          m.id ? `usr:${m.id}` : null,
          m.email ? `mail:${m.email.toLowerCase()}` : null,
        ].filter(Boolean))
      );

      existingLocal.forEach((localEmp) => {
        const keys = [
          localEmp.employee_id ? `emp:${localEmp.employee_id}` : null,
          localEmp.id ? `usr:${localEmp.id}` : null,
          localEmp.email ? `mail:${localEmp.email.toLowerCase()}` : null,
        ].filter(Boolean);
        if (!keys.some((k) => seenKeys.has(k))) {
          mapped.push(localEmp);
        }
      });

      saveAllEmployees(mapped);
      return mapped;
    }
  } catch (e) {
    console.warn('Could not fetch employees from live Odoo backend:', e);
  }
  return existingLocal;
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
              ...(data.managerId ? { parent_id: Number(data.managerId) } : {}),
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
    managerId: data.managerId ? Number(data.managerId) : null,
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
  const origEmailLower = (updatedData.originalEmail || '').trim().toLowerCase();
  let index = -1;
  if (origEmailLower) {
    index = employees.findIndex((e) => (e.email || '').toLowerCase() === origEmailLower);
  }
  if (index === -1 && updatedData.odooEmpId) {
    index = employees.findIndex((e) => String(e.employee_id) === String(updatedData.odooEmpId));
  }
  if (index === -1) {
    index = employees.findIndex((e) => String(e.id) === String(id));
  }
  if (index === -1) {
    index = employees.findIndex((e) => String(e.employee_id) === String(id));
  }

  if (index === -1) {
    return { success: false, error: 'Employee not found.' };
  }

  const existing = employees[index];
  const oldEmail = existing.email.toLowerCase();
  const newEmail = (updatedData.email || existing.email).trim().toLowerCase();

  // If email is changing, verify uniqueness
  if (newEmail !== oldEmail) {
    const emailConflict = employees.some(
      (e, idx) => idx !== index && (e.email || '').toLowerCase() === newEmail
    );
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
                ...(updatedData.managerId !== undefined
                  ? { parent_id: updatedData.managerId ? Number(updatedData.managerId) : false }
                  : {}),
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

/**
 * Returns active Project Managers and Team Leaders eligible to be assigned as Reporting Manager.
 */
export function getManagerAndTeamLeadOptions(excludeId = null, sourceList = null) {
  const pool = Array.isArray(sourceList) && sourceList.length > 0 ? sourceList : getAllEmployees();
  const seen = new Set();
  return pool
    .filter((emp) => {
      if (emp.status === 'Inactive' || emp.employmentStatus === 'past') return false;
      const empId = emp.odooEmpId || emp.employee_id || emp.id;
      if (
        excludeId != null &&
        (String(emp.id) === String(excludeId) ||
          String(emp.employee_id) === String(excludeId) ||
          String(emp.odooEmpId) === String(excludeId))
      ) {
        return false;
      }
      const nameLower = (emp.name || '').toLowerCase();
      const titleLower = (emp.job_title || emp.roleLabel || '').toLowerCase();
      const isRoleMatch = ['project_manager', 'team_lead'].includes(emp.role);
      const isTitleMatch =
        titleLower.includes('project manager') ||
        titleLower.includes('team lead') ||
        titleLower.includes('development lead') ||
        nameLower.includes('project manager') ||
        nameLower.includes('porject manager') ||
        nameLower.includes('team lead');
      if (!isRoleMatch && !isTitleMatch) return false;
      const dedupeKey = String(empId || emp.name);
      if (seen.has(dedupeKey)) return false;
      seen.add(dedupeKey);
      return true;
    })
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export function getAssignedEmployeesForManager(managerId, managerName = '') {
  const mgrNameLower = (managerName || '').trim().toLowerCase();
  return getAllEmployees()
    .filter((emp) => {
      if (emp.status === 'Inactive' || emp.employmentStatus === 'past') return false;
      if (['team_lead', 'project_manager'].includes(emp.role)) return false;
      const isSelf =
        (managerId && (String(emp.employee_id) === String(managerId) || String(emp.id) === String(managerId))) ||
        (mgrNameLower && (emp.name || '').trim().toLowerCase() === mgrNameLower);
      if (isSelf) return false;
      const matchesId = managerId && emp.managerId && Number(emp.managerId) === Number(managerId);
      const matchesName = mgrNameLower && (emp.manager || '').trim().toLowerCase() === mgrNameLower;
      return Boolean(matchesId || matchesName);
    })
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

const PM_APPROVED_LEAVES_KEY = 'latitude_pm_approved_leaves';

export function getPmApprovedLeaveIds() {
  try {
    const raw = localStorage.getItem(PM_APPROVED_LEAVES_KEY);
    return raw ? JSON.parse(raw) || [] : [];
  } catch {
    return [];
  }
}

export function markLeavePmApproved(leaveId) {
  const idStr = String(leaveId);
  const current = getPmApprovedLeaveIds();
  if (!current.includes(idStr)) {
    try {
      localStorage.setItem(PM_APPROVED_LEAVES_KEY, JSON.stringify([...current, idStr]));
    } catch {
      // ignore storage errors
    }
  }
}

export function doesLeaveRequirePmApproval(leave, liveEmployees = []) {
  const typeName = Array.isArray(leave?.holiday_status_id)
    ? leave.holiday_status_id[1]
    : (leave?.leaveLabel || '');
  // Sick Leave always goes directly to HR
  if ((typeName || '').toLowerCase().includes('sick')) return false;

  const empId = Array.isArray(leave?.employee_id) ? leave.employee_id[0] : leave?.employee_id;
  const empName = Array.isArray(leave?.employee_id) ? leave.employee_id[1] : '';
  const allLocal = getAllEmployees();

  const liveEmp =
    Array.isArray(liveEmployees) && liveEmployees.length > 0
      ? (empId && liveEmployees.find((e) => String(e.id) === String(empId) || String(e.employee_id) === String(empId))) ||
        (empName && liveEmployees.find((e) => (e.name || '').toLowerCase() === empName.toLowerCase()))
      : null;

  const localEmp =
    (empId && allLocal.find((e) => String(e.employee_id) === String(empId) || String(e.id) === String(empId))) ||
    (empName && allLocal.find((e) => (e.name || '').toLowerCase() === empName.toLowerCase()));

  const role = liveEmp?.role || localEmp?.role || 'employee';
  if (['team_lead', 'project_manager'].includes(role)) return false;

  const hasOdooParent = Boolean(
    Array.isArray(liveEmp?.parent_id) ? liveEmp.parent_id[0] : liveEmp?.parent_id
  );
  const hasLocalMgr = Boolean(
    localEmp?.managerId || (localEmp?.manager && localEmp.manager !== 'Leadership Board')
  );
  return hasOdooParent || hasLocalMgr;
}

export function isLeavePendingHrApproval(leave, liveEmployees = []) {
  if (!leave) return false;
  if (leave.state === 'validate1') return true;
  if (leave.state !== 'confirm') return false;
  if (getPmApprovedLeaveIds().includes(String(leave.id))) return true;
  return !doesLeaveRequirePmApproval(leave, liveEmployees);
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
  const currentList = getCurrentEmployees(employees);
  const pastList = getPastEmployees(employees);

  const roleCounts = currentList.reduce((acc, emp) => {
    const r = emp.role || 'employee';
    acc[r] = (acc[r] || 0) + 1;
    return acc;
  }, {});

  const deptCounts = currentList.reduce((acc, emp) => {
    const d = emp.department || 'Other';
    acc[d] = (acc[d] || 0) + 1;
    return acc;
  }, {});

  const activeCount = currentList.length;

  return {
    totalEmployees: total,
    currentEmployees: currentList.length,
    pastEmployees: pastList.length,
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
  // LAPTOPS (MacBooks & Windows Laptops)
  {
    id: 'INV-LAP-001',
    name: 'MacBook Pro 16" M2 Pro (32GB RAM / 512GB SSD)',
    category: 'Laptop',
    subCategory: 'MacBook',
    serialNumber: 'MBP-M2-9921',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Storage Rack A1',
    specifications: 'Apple M2 Pro 12-Core, 32GB Unified Memory, 512GB NVMe SSD, Space Grey',
  },
  {
    id: 'INV-LAP-002',
    name: 'MacBook Air 15" M3 (16GB RAM / 512GB SSD)',
    category: 'Laptop',
    subCategory: 'MacBook',
    serialNumber: 'MBA-M3-7714',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Storage Rack A1',
    specifications: 'Apple M3 8-Core CPU / 10-Core GPU, 16GB Unified RAM, 512GB SSD, Midnight',
  },
  {
    id: 'INV-LAP-003',
    name: 'MacBook Pro 14" M3 Pro (18GB RAM / 512GB SSD)',
    category: 'Laptop',
    subCategory: 'MacBook',
    serialNumber: 'MBP-M3P-3312',
    condition: 'Excellent',
    status: 'assigned',
    assignedTo: { id: 101, name: 'Aarav Sharma', email: 'aarav.sharma@latitudetechnolabs.org' },
    assignedDate: '2026-02-01',
    location: 'Workstation Bay 3A',
    specifications: 'Apple M3 Pro 11-Core, 18GB Unified Memory, 512GB SSD, Space Black',
  },
  {
    id: 'INV-LAP-004',
    name: 'Dell XPS 15 9530 (i7-13700H / 32GB RAM / 1TB SSD)',
    category: 'Laptop',
    subCategory: 'Windows',
    serialNumber: 'DELL-XPS-4431',
    condition: 'Brand New',
    status: 'assigned',
    assignedTo: { id: 3, name: 'Aryan Patel', email: 'aryan.p@latitudetechnolabs.org' },
    assignedDate: '2026-01-15',
    location: 'Workstation Bay 4B',
    specifications: 'Intel Core i7-13700H, 32GB DDR5, 1TB NVMe, RTX 4060, Platinum Silver',
  },
  {
    id: 'INV-LAP-005',
    name: 'Lenovo ThinkPad T14 Gen 4 (AMD Ryzen 7 PRO / 16GB RAM)',
    category: 'Laptop',
    subCategory: 'Windows',
    serialNumber: 'LNV-TP-8871',
    condition: 'Good',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Storage Rack A2',
    specifications: 'AMD Ryzen 7 PRO 7840U, 16GB LPDDR5x, 512GB SSD, Thunder Black',
  },
  {
    id: 'INV-LAP-006',
    name: 'HP EliteBook 840 G10 (i7-1365U / 16GB RAM / 512GB SSD)',
    category: 'Laptop',
    subCategory: 'Windows',
    serialNumber: 'HP-ELB-5592',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Storage Rack A2',
    specifications: 'Intel Core i7-1365U vPro, 16GB DDR5, 512GB PCIe NVMe SSD, Natural Silver',
  },

  // SCREENS / MONITORS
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
    id: 'INV-MON-003',
    name: 'Samsung ViewFinity S8 32" 4K IPS Professional Display',
    category: 'Monitor',
    serialNumber: 'SAM-VF8-119',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Display Depot D1',
    specifications: '32" 4K UHD (3840 x 2160), 98% DCI-P3, HDR600, USB-C with 90W Charging',
  },

  // MICE
  {
    id: 'INV-MOU-001',
    name: 'Logitech MX Master 3S Wireless Mouse (Graphite)',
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
    id: 'INV-MOU-004',
    name: 'Apple Magic Mouse 2 (Space Grey Multi-Touch)',
    category: 'Mouse',
    serialNumber: 'APL-MM2-990',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Shelf B1',
    specifications: 'Wireless Multi-Touch Surface, Lightning to USB-C Rechargeable',
  },

  // KEYBOARDS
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
    id: 'INV-KEY-003',
    name: 'Apple Magic Keyboard with Touch ID & Numeric Keypad',
    category: 'Keyboard',
    serialNumber: 'APL-MK-TOUCH-41',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Shelf C1',
    specifications: 'Built-in Touch ID Sensor, Full Numeric Keypad, USB-C to Lightning Cable, Black Keys',
  },

  // HEADPHONES & HEADSETS
  {
    id: 'INV-HDP-001',
    name: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
    category: 'Headphones',
    serialNumber: 'SNY-XM5-8812',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Audio Cabinet A1',
    specifications: 'Industry Leading Active Noise Canceling, 8-Mic Array, 30-Hour Battery, Black',
  },
  {
    id: 'INV-HDP-002',
    name: 'Bose QuietComfort 45 Bluetooth Wireless Headphones',
    category: 'Headphones',
    serialNumber: 'BOS-QC45-6619',
    condition: 'Excellent',
    status: 'assigned',
    assignedTo: { id: 3, name: 'Aryan Patel', email: 'aryan.p@latitudetechnolabs.org' },
    assignedDate: '2026-01-15',
    location: 'Workstation Bay 4B',
    specifications: 'TriPort Acoustic Architecture, Quiet & Aware Modes, 24-Hour Battery, Triple Black',
  },
  {
    id: 'INV-HDP-003',
    name: 'Jabra Evolve2 65 UC Wireless Stereo Headset with Boom Mic',
    category: 'Headphones',
    serialNumber: 'JBR-EV2-3301',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Audio Cabinet A2',
    specifications: '3-Microphone Call Technology, 37-Hour Battery, BusyLight Indicator, USB-C Link 380',
  },

  // RAM & MEMORY MODULES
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
    id: 'INV-RAM-003',
    name: 'Corsair Vengeance 32GB (2x16GB) DDR5 4800MHz SODIMM Kit',
    category: 'RAM',
    serialNumber: 'COR-DDR5-32K-04',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'Secure Anti-Static Storage Locker',
    specifications: 'Dual Channel 32GB Kit (2x16GB) DDR5 4800MHz CL40 Laptop Upgrade Kit',
  },

  // ACCESSORIES & DOCKS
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
  {
    id: 'INV-ACC-002',
    name: 'Dell Thunderbolt 4 Dock WD22TB4 (180W Adapter)',
    category: 'Accessory',
    serialNumber: 'DELL-TB4-778',
    condition: 'Brand New',
    status: 'in_stock',
    assignedTo: null,
    assignedDate: null,
    location: 'IT Storage Rack B1',
    specifications: 'Dual 4K / Single 8K Support, 130W Power Delivery to Dell systems, 40Gbps Data Transfer',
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
    if (raw) {
      const parsed = JSON.parse(raw);
      // Ensure in-stock items never retain any assignedTo
      const sanitized = parsed.map((it) => {
        if (it.status === 'in_stock') {
          return { ...it, assignedTo: null, assignedDate: null };
        }
        return it;
      });
      // Check if newly added default items (e.g. Headphones or MacBooks) are missing
      const existingIds = new Set(sanitized.map((i) => i.id));
      const missingDefaults = DEFAULT_INVENTORY_ITEMS.filter((d) => !existingIds.has(d.id));
      if (missingDefaults.length > 0) {
        const merged = [...sanitized, ...missingDefaults];
        localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
      return sanitized;
    }
  } catch (e) {
    console.warn('Could not read inventory records from storage:', e);
  }
  localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(DEFAULT_INVENTORY_ITEMS));
  return DEFAULT_INVENTORY_ITEMS;
}

export function saveInventoryItems(items) {
  try {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(items));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('latitude_inventory_updated', { detail: items }));
    }
  } catch (e) {
    console.warn('Could not save inventory records:', e);
  }
}

// Match all currently assigned IT inventory products held by an employee
export function getInventoryItemsForEmployee(emp, allItems = null) {
  if (!emp) return [];
  const items = Array.isArray(allItems) ? allItems : getInventoryItems();
  const candidateIds = [emp.id, emp.employee_id].filter((v) => v !== undefined && v !== null).map(String);
  const candidateEmail = (emp.work_email || emp.email || '').toLowerCase().trim();
  const candidateName = (emp.name || '').toLowerCase().trim();

  return items.filter((item) => {
    if (item.status !== 'assigned' || !item.assignedTo) return false;
    const aId = item.assignedTo.id !== undefined && item.assignedTo.id !== null ? String(item.assignedTo.id) : null;
    const aEmail = (item.assignedTo.email || '').toLowerCase().trim();
    const aName = (item.assignedTo.name || '').toLowerCase().trim();

    if (candidateEmail && aEmail && candidateEmail === aEmail) return true;
    if (aId && candidateIds.includes(aId)) return true;
    if (candidateName && aName && candidateName === aName) return true;
    return false;
  });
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
    specsMap: data.specsMap || null,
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
export async function deactivateEmployeeInOdoo(employeeId, userId, exitMetadata = {}) {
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

  // Move employee from Current Employees to Past Employees registry
  markEmployeeAsOffboarded({
    employeeId,
    userId,
    ...exitMetadata,
  });
  return true;
}

// =========================================================================
// COMPANY YEARLY PERMANENT LEAVES & HOLIDAYS MANAGEMENT
// =========================================================================

export const COMPANY_HOLIDAYS_STORAGE_KEY = 'latitude_company_yearly_holidays';

export const DEFAULT_YEARLY_HOLIDAYS = [
  {
    id: 'hol-2026-01',
    name: "New Year's Day",
    date: '2026-01-01',
    year: '2026',
    category: 'Public Holiday',
    description: 'Annual corporate New Year holiday',
    isMandatory: true,
  },
  {
    id: 'hol-2026-02',
    name: 'Makar Sankranti / Pongal',
    date: '2026-01-14',
    year: '2026',
    category: 'Cultural Festival',
    description: 'Harvest festival off',
    isMandatory: true,
  },
  {
    id: 'hol-2026-03',
    name: 'Republic Day',
    date: '2026-01-26',
    year: '2026',
    category: 'National Holiday',
    description: 'National holiday in honor of the Constitution of India',
    isMandatory: true,
  },
  {
    id: 'hol-2026-04',
    name: 'Maha Shivratri',
    date: '2026-02-15',
    year: '2026',
    category: 'Festival Holiday',
    description: 'Religious festival observance',
    isMandatory: true,
  },
  {
    id: 'hol-2026-05',
    name: 'Holi (Festival of Colors)',
    date: '2026-03-04',
    year: '2026',
    category: 'Festival Holiday',
    description: 'Annual spring festival holiday',
    isMandatory: true,
  },
  {
    id: 'hol-2026-06',
    name: 'Good Friday',
    date: '2026-04-03',
    year: '2026',
    category: 'Public Holiday',
    description: 'Christian holy day observance',
    isMandatory: true,
  },
  {
    id: 'hol-2026-07',
    name: 'Independence Day',
    date: '2026-08-15',
    year: '2026',
    category: 'National Holiday',
    description: 'Celebration of Indian Independence',
    isMandatory: true,
  },
  {
    id: 'hol-2026-08',
    name: 'Raksha Bandhan',
    date: '2026-08-28',
    year: '2026',
    category: 'Festival Holiday',
    description: 'Celebration of sibling bonds',
    isMandatory: true,
  },
  {
    id: 'hol-2026-09',
    name: 'Janmashtami',
    date: '2026-09-04',
    year: '2026',
    category: 'Festival Holiday',
    description: 'Lord Krishna birth celebration',
    isMandatory: true,
  },
  {
    id: 'hol-2026-10',
    name: 'Gandhi Jayanti',
    date: '2026-10-02',
    year: '2026',
    category: 'National Holiday',
    description: 'National holiday commemorating Mahatma Gandhi',
    isMandatory: true,
  },
  {
    id: 'hol-2026-11',
    name: 'Dussehra (Vijayadashami)',
    date: '2026-10-20',
    year: '2026',
    category: 'Festival Holiday',
    description: 'Major festival celebrating the victory of good over evil',
    isMandatory: true,
  },
  {
    id: 'hol-2026-12',
    name: 'Diwali (Deepavali)',
    date: '2026-11-08',
    year: '2026',
    category: 'Festival Holiday',
    description: 'Festival of Lights - Grand corporate festival holiday',
    isMandatory: true,
  },
  {
    id: 'hol-2026-13',
    name: 'Govardhan Puja / New Year (Gujarati)',
    date: '2026-11-09',
    year: '2026',
    category: 'Festival Holiday',
    description: 'Traditional Gujarati New Year & Bestu Varas holiday',
    isMandatory: true,
  },
  {
    id: 'hol-2026-14',
    name: 'Bhai Dooj',
    date: '2026-11-11',
    year: '2026',
    category: 'Festival Holiday',
    description: 'Post-Diwali holiday',
    isMandatory: true,
  },
  {
    id: 'hol-2026-15',
    name: 'Christmas Day',
    date: '2026-12-25',
    year: '2026',
    category: 'Public Holiday',
    description: 'Christmas corporate year-end holiday',
    isMandatory: true,
  },
];

export function getCompanyHolidays(selectedYear = null) {
  try {
    const raw = localStorage.getItem(COMPANY_HOLIDAYS_STORAGE_KEY);
    let holidays = raw ? JSON.parse(raw) : null;
    if (!holidays || !Array.isArray(holidays) || holidays.length === 0) {
      holidays = DEFAULT_YEARLY_HOLIDAYS;
      localStorage.setItem(COMPANY_HOLIDAYS_STORAGE_KEY, JSON.stringify(holidays));
    }
    if (selectedYear && selectedYear !== 'all') {
      return holidays.filter((h) => String(h.year) === String(selectedYear) || (h.date && h.date.startsWith(String(selectedYear))));
    }
    return holidays;
  } catch (err) {
    console.error('Failed to get company holidays:', err);
    return DEFAULT_YEARLY_HOLIDAYS;
  }
}

export function saveCompanyHolidays(holidays) {
  try {
    localStorage.setItem(COMPANY_HOLIDAYS_STORAGE_KEY, JSON.stringify(holidays));
    window.dispatchEvent(new CustomEvent('company_holidays_updated', { detail: holidays }));
    return true;
  } catch (err) {
    console.error('Failed to save company holidays:', err);
    return false;
  }
}

export function addCompanyHoliday(data) {
  const current = getCompanyHolidays();
  const year = data.date ? data.date.split('-')[0] : '2026';
  const newHoliday = {
    id: `hol-${Date.now()}`,
    name: data.name.trim(),
    date: data.date,
    year,
    category: data.category || 'Festival Holiday',
    description: data.description || 'Company Permanent Leave',
    isMandatory: true,
    createdBy: 'HR Administration',
    createdAt: new Date().toISOString(),
  };

  const updated = [...current, newHoliday].sort((a, b) => a.date.localeCompare(b.date));
  saveCompanyHolidays(updated);
  return newHoliday;
}

export function deleteCompanyHoliday(id) {
  const current = getCompanyHolidays();
  const updated = current.filter((h) => h.id !== id);
  saveCompanyHolidays(updated);
  return true;
}

// =========================================================================
// UNIFIED HELP-DESK TICKET STORE (IT, HR, DEVOPS, GENERAL — ALL STATUSES)
// =========================================================================

export const ALL_TICKETS_STORAGE_KEY = 'latitude_all_tickets_v1';
export const IT_TICKETS_STORAGE_KEY = 'latitude_it_tickets_v1';

export const DEFAULT_ENTERPRISE_TICKETS = [
  {
    id: 'IT-0004',
    rawId: 4,
    topic: 'it_related',
    department: 'IT',
    category: 'Laptop Hardware & Repair Issue',
    priority: 'Medium',
    subject: 'Upgrade MacBook RAM & Performance Check',
    description: '<p>Developer requesting hardware performance diagnostic and internal thermal paste cleaning for MacBook Pro M2.</p>',
    requester: 'Rahul Desai (employee)',
    email: 'employee@gmail.com',
    deviceTag: 'MBP-M2-9921',
    createdDate: '19 Nov 2026',
    updatedDate: '24 Nov 2026',
    solveDate: null,
    status: 'Open',
    solution: '',
    resolutionNotes: '',
    rawState: 'submit',
  },
  {
    id: 'IT-0003',
    rawId: 3,
    topic: 'it_related',
    department: 'IT',
    category: 'External Monitor & Peripherals',
    priority: 'High',
    subject: 'Dell UltraSharp 27" Display Flickering over Type-C',
    description: '<p>External monitor intermittently goes dark when connecting through Thunderbolt dock on Workstation Desk 14B.</p>',
    requester: 'Sameer Khan (pm)',
    email: 'pm@gmail.com',
    deviceTag: 'MON-DELL-4410',
    createdDate: '18 Nov 2026',
    updatedDate: '22 Nov 2026',
    solveDate: '2026-11-22T10:00:00Z',
    status: 'Resolved',
    solution: '',
    resolutionNotes: 'Replaced USB-C Thunderbolt cable and updated monitor firmware. Under 48h monitoring.',
    rawState: 'solve',
  },
  {
    id: 'IT-0002',
    rawId: 2,
    topic: 'it_related',
    department: 'IT',
    category: 'Office Wi-Fi & LAN Network',
    priority: 'Urgent',
    subject: '5GHz Office Wi-Fi Dropping connection in Engineering Bay',
    description: '<p>All developers in Bay 4B experiencing packet loss and high latency during daily standup Google Meet calls.</p>',
    requester: 'Rohan Verma (devops)',
    email: 'devops@gmail.com',
    deviceTag: 'NET-AP-HQ02',
    createdDate: '15 Nov 2026',
    updatedDate: '16 Nov 2026',
    solveDate: '2026-11-16T14:30:00Z',
    status: 'Closed',
    solution: 'Rebooted Cisco access point in Bay 4, assigned dedicated 80MHz channel, and verified zero packet loss.',
    resolutionNotes: 'Access point rebooted and channels segregated.',
    rawState: 'done',
  },
  {
    id: 'TICK-0101',
    rawId: 101,
    topic: 'hr_related',
    department: 'HR',
    category: 'Payroll & Salary Slip',
    priority: 'Medium',
    subject: 'Form 16 & Q3 Tax Deduction Clarification',
    description: '<p>Requesting updated HRA exemption breakup reflected in the November payslip.</p>',
    requester: 'Sneha Nair',
    email: 'sneha.nair@latitudetechnolabs.org',
    deviceTag: '',
    createdDate: '20 Nov 2026',
    updatedDate: '21 Nov 2026',
    solveDate: '2026-11-21T11:15:00Z',
    status: 'Resolved',
    solution: 'Updated TDS declaration applied and revised payslip dispatched.',
    resolutionNotes: 'Payroll team verified rent receipts and re-issued breakdown.',
    rawState: 'solve',
  },
  {
    id: 'TICK-0102',
    rawId: 102,
    topic: 'hr_related',
    department: 'HR',
    category: 'Experience & Employment Letter',
    priority: 'Low',
    subject: 'Address Verification Letter for Bank KYC',
    description: '<p>Need signed bonafide employment letter with current residential address for housing loan KYC.</p>',
    requester: 'Rahul Desai',
    email: 'employee@gmail.com',
    deviceTag: '',
    createdDate: '24 Nov 2026',
    updatedDate: '24 Nov 2026',
    solveDate: null,
    status: 'Open',
    solution: '',
    resolutionNotes: '',
    rawState: 'submit',
  },
  {
    id: 'TICK-0103',
    rawId: 103,
    topic: 'access_issue',
    department: 'DevOps',
    category: 'VPN & SSH Access',
    priority: 'High',
    subject: 'Staging Kubernetes Cluster Read Access',
    description: '<p>Need temporary kubeconfig RBAC access for staging namespace deployment verification.</p>',
    requester: 'Nikhil Gupta',
    email: 'tl@gmail.com',
    deviceTag: 'K8S-STG-01',
    createdDate: '12 Nov 2026',
    updatedDate: '13 Nov 2026',
    solveDate: '2026-11-13T16:00:00Z',
    status: 'Closed',
    solution: 'Granted read-only staging role binding via OIDC group.',
    resolutionNotes: 'RBAC policy applied and confirmed with team lead.',
    rawState: 'done',
  },
];

export function normalizeTicketDepartment(rawDept, topic = '') {
  const d = (rawDept || '').toLowerCase().trim();
  if (d === 'hr' || /\bhr\b/.test(d) || d.includes('human resource') || d.includes('payroll') || d.includes('people')) {
    return 'HR';
  }
  if (d === 'devops' || d.includes('devops') || d.includes('cloud')) {
    return 'DevOps';
  }
  if (d === 'it' || /\bit\b/.test(d) || d.includes('it support') || d.includes('information tech') || d.includes('hardware')) {
    return 'IT';
  }
  if (d === 'general') {
    if (topic === 'it_related') return 'IT';
    if (topic === 'hr_related') return 'HR';
    if (topic === 'access_issue') return 'DevOps';
    return 'General';
  }
  if (topic === 'it_related') return 'IT';
  if (topic === 'hr_related') return 'HR';
  if (topic === 'access_issue') return 'DevOps';
  return rawDept || 'General';
}

export function filterTicketsByDepartment(tickets = [], departmentFilter = null) {
  const list = Array.isArray(tickets) ? tickets : [];
  if (!departmentFilter || departmentFilter === 'ALL') return list;
  const normFilter = normalizeTicketDepartment(departmentFilter);
  return list.filter((t) => normalizeTicketDepartment(t.department, t.topic) === normFilter);
}

export function mapRawOdooTicket(t, defaultRequester = 'Employee') {
  const rawIssue = t?.issue || '';
  const h3Match = rawIssue.match(/<h3>(.*?)<\/h3>/i);
  const deptMatch = rawIssue.match(/Department:<\/strong>\s*([^|<]+)/i);
  const catMatch = rawIssue.match(/Category:<\/strong>\s*([^|<]+)/i);
  const priMatch = rawIssue.match(/Priority:<\/strong>\s*([^|<]+)/i);
  const tagMatch = rawIssue.match(/Asset Tag:<\/strong>\s*([^|<]+)/i);
  const targetUserMatch = rawIssue.match(/Target User:<\/strong>\s*([^|<]+)/i);
  const emailMatch = rawIssue.match(/Target Email:<\/strong>\s*([^|<]+)/i);
  const empIdMatch = rawIssue.match(/Employee ID:<\/strong>\s*([^|<]+)/i);
  const solMatch =
    rawIssue.match(/Permanent Solution:?<\/h4>\s*<p>(.*?)<\/p>/is) ||
    rawIssue.match(/Solution:<\/strong>\s*([^|<]+)/i);
  const notesMatch = rawIssue.match(/Resolution Notes:<\/strong>\s*([^|<]+)/i);

  const normDept = normalizeTicketDepartment(deptMatch?.[1], t?.topic);
  const subject = h3Match?.[1]
    ? h3Match[1].replace(/<[^>]*>/g, '').trim()
    : (rawIssue.replace(/<[^>]*>/g, '').trim().slice(0, 60) || `${normDept} Ticket #${t?.id}`);

  const solution = solMatch?.[1]?.replace(/<[^>]*>/g, '').trim() || '';
  const resolutionNotes = notesMatch?.[1]?.replace(/<[^>]*>/g, '').trim() || '';

  let status = 'Open';
  if (/Status:\s*Closed/i.test(rawIssue) || /it-closed-solution/i.test(rawIssue) || solution) {
    status = 'Closed';
  } else if (/Status:\s*In Progress/i.test(rawIssue)) {
    status = 'In Progress';
  } else if (/Status:\s*Resolved/i.test(rawIssue) || t?.state === 'done' || t?.state === 'solve') {
    status = 'Resolved';
  }

  const requester =
    targetUserMatch?.[1]?.trim() ||
    (Array.isArray(t?.user_id) ? t.user_id[1] : defaultRequester || 'Employee');
  const parsedEmail = emailMatch?.[1]?.trim() || '';
  const parsedEmpId = empIdMatch?.[1]?.trim() || null;
  const userId = Array.isArray(t?.user_id) ? t.user_id[0] : (typeof t?.user_id === 'number' ? t.user_id : null);
  const createdDate = t?.create_date
    ? new Date(t.create_date.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Recent';
  const updatedDate = t?.write_date
    ? new Date(t.write_date.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : createdDate;

  const prefix = normDept === 'IT' ? 'IT' : 'TICK';
  return {
    id: `${prefix}-${String(t?.id || '').padStart(4, '0')}`,
    rawId: t?.id,
    topic: t?.topic,
    department: normDept,
    category: catMatch?.[1]?.trim() || t?.topic || 'General Inquiry',
    priority: priMatch?.[1]?.trim() || 'Medium',
    subject,
    description: rawIssue || '<p>No description provided</p>',
    requester,
    userId,
    employeeId: parsedEmpId,
    email: parsedEmail,
    deviceTag: tagMatch?.[1]?.trim() || '',
    date: createdDate,
    createdDate,
    updatedDate,
    solveDate: t?.solve_date || null,
    status,
    solution,
    resolutionNotes,
    rawState: t?.state,
    activity: [
      {
        author: requester,
        date: createdDate,
        message: 'Ticket recorded in helpdesk queue.',
      },
    ],
  };
}

export function getAllStoredTickets(departmentFilter = null) {
  try {
    const rawAll = localStorage.getItem(ALL_TICKETS_STORAGE_KEY);
    const rawIt = localStorage.getItem(IT_TICKETS_STORAGE_KEY);
    let mergedMap = new Map();

    if (rawAll) {
      const parsedAll = JSON.parse(rawAll);
      if (Array.isArray(parsedAll)) {
        parsedAll.forEach((t) => mergedMap.set(t.id, t));
      }
    }

    if (rawIt) {
      const parsedIt = JSON.parse(rawIt);
      if (Array.isArray(parsedIt)) {
        parsedIt.forEach((t) => {
          if (!mergedMap.has(t.id)) {
            mergedMap.set(t.id, { ...t, department: normalizeTicketDepartment(t.department, t.topic) });
          }
        });
      }
    }

    if (mergedMap.size === 0) {
      DEFAULT_ENTERPRISE_TICKETS.forEach((t) => mergedMap.set(t.id, t));
      localStorage.setItem(ALL_TICKETS_STORAGE_KEY, JSON.stringify(DEFAULT_ENTERPRISE_TICKETS));
    } else {
      // Ensure non-IT defaults exist if upgrading from IT-only storage
      DEFAULT_ENTERPRISE_TICKETS.forEach((def) => {
        if (!mergedMap.has(def.id)) {
          mergedMap.set(def.id, def);
        }
      });
    }

    const list = Array.from(mergedMap.values());
    return filterTicketsByDepartment(list, departmentFilter);
  } catch (e) {
    console.warn('Failed to load stored tickets:', e);
    return filterTicketsByDepartment(DEFAULT_ENTERPRISE_TICKETS, departmentFilter);
  }
}

export function saveAllStoredTickets(tickets) {
  try {
    const nextSerialized = JSON.stringify(tickets);
    const prevSerialized = localStorage.getItem(ALL_TICKETS_STORAGE_KEY);
    localStorage.setItem(ALL_TICKETS_STORAGE_KEY, nextSerialized);
    const itOnly = tickets.filter((t) => normalizeTicketDepartment(t.department, t.topic) === 'IT');
    localStorage.setItem(IT_TICKETS_STORAGE_KEY, JSON.stringify(itOnly));
    if (typeof window !== 'undefined' && prevSerialized !== nextSerialized) {
      window.dispatchEvent(new CustomEvent('latitude_tickets_updated', { detail: tickets }));
    }
  } catch (e) {
    console.warn('Failed to save tickets to storage:', e);
  }
}

export function upsertStoredTicket(ticket) {
  const existing = getAllStoredTickets();
  const idx = existing.findIndex(
    (t) =>
      (ticket.rawId && t.rawId && Number(t.rawId) === Number(ticket.rawId)) ||
      (ticket.id && t.id === ticket.id)
  );
  let next;
  if (idx >= 0) {
    next = existing.map((t, i) => (i === idx ? { ...t, ...ticket } : t));
  } else {
    next = [ticket, ...existing];
  }
  saveAllStoredTickets(next);
  return next;
}

export function mergeOdooTicketsWithLocal(odooMappedTickets = []) {
  const currentLocal = getAllStoredTickets();
  const mergedMap = new Map();
  currentLocal.forEach((t) => mergedMap.set(t.rawId ? `raw:${t.rawId}` : t.id, t));
  odooMappedTickets.forEach((t) => {
    const key = t.rawId ? `raw:${t.rawId}` : t.id;
    const prev = mergedMap.get(key) || {};
    const preservedStatus =
      prev.status === 'Closed' && (t.status === 'Resolved' || !t.status) && !t.solution
        ? 'Closed'
        : t.status || prev.status || 'Open';
    mergedMap.set(key, {
      ...prev,
      ...t,
      status: preservedStatus,
      solution: t.solution || prev.solution || '',
      resolutionNotes: t.resolutionNotes || prev.resolutionNotes || '',
      email: t.email || prev.email || '',
    });
  });
  const merged = Array.from(mergedMap.values());
  saveAllStoredTickets(merged);
  return merged;
}

// =========================================================================
// QUARTERLY PMS ARCHIVE STORE (Retains All Quarters & Years for HR Review)
// =========================================================================

export const PMS_ARCHIVE_STORAGE_KEY = 'latitude_pms_archive_v2';

export function extractPmsPeriod(rev) {
  let year = '2026';
  if (rev?.quarter_start_date) {
    year = String(rev.quarter_start_date).split('-')[0];
  } else if (rev?.create_quarter_date) {
    year = String(rev.create_quarter_date).split('-')[0];
  }

  let qNumber = '4';
  if (rev?.quarter_name) {
    const qStr = String(rev.quarter_name).trim().toUpperCase();
    if (['1', '2', '3', '4'].includes(qStr)) qNumber = qStr;
    else if (qStr === 'Q1') qNumber = '1';
    else if (qStr === 'Q2') qNumber = '2';
    else if (qStr === 'Q3') qNumber = '3';
    else if (qStr === 'Q4') qNumber = '4';
  } else if (rev?.quarter_start_date || rev?.create_quarter_date) {
    const dt = rev.quarter_start_date || rev.create_quarter_date;
    const month = parseInt(String(dt).split('-')[1], 10);
    if (month >= 1 && month <= 3) qNumber = '1';
    else if (month >= 4 && month <= 6) qNumber = '2';
    else if (month >= 7 && month <= 9) qNumber = '3';
    else if (month >= 10 && month <= 12) qNumber = '4';
  }

  return {
    year,
    qNumber,
    quarterLabel: `Q${qNumber}`,
    fullLabel: `Q${qNumber} ${year}`,
  };
}

export function getStoredPmsReviews() {
  try {
    localStorage.removeItem('latitude_pms_archive_v1');
    const raw = localStorage.getItem(PMS_ARCHIVE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.warn('Failed to read PMS archive:', e);
  }
  return [];
}

export function saveStoredPmsReviews(reviews) {
  try {
    localStorage.setItem(PMS_ARCHIVE_STORAGE_KEY, JSON.stringify(reviews));
  } catch (e) {
    console.warn('Failed to save PMS archive:', e);
  }
}

export function mergePmsReviewsWithArchive(liveOdooReviews = []) {
  const cleanLive = Array.isArray(liveOdooReviews)
    ? [...liveOdooReviews].sort((a, b) => Number(b.id) - Number(a.id))
    : [];
  saveStoredPmsReviews(cleanLive);
  return cleanLive;
}

export function upsertStoredPmsReview(rev) {
  const existing = getStoredPmsReviews();
  const idx = existing.findIndex((r) => String(r.id) === String(rev.id));
  const next = idx >= 0
    ? existing.map((r, i) => (i === idx ? { ...r, ...rev } : r))
    : [rev, ...existing];
  saveStoredPmsReviews(next);
  return next;
}
