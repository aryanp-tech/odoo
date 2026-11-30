// src/services/notificationService.js
// Enterprise Notification Center & Event Engine
// Handles: IT Hardware Handover Alerts, PMS Reviews, Polls/Announcements,
// Leave Approvals/Rejections, and Upcoming Birthday Announcements.

const NOTIFICATIONS_STORAGE_KEY = 'latitude_enterprise_notifications_v2';
const BIRTHDAY_CHECK_KEY = 'latitude_last_birthday_check_v2';
const EMPLOYEES_REGISTRY_KEY = 'latitude_enterprise_employees_v1';
const OFFBOARDING_REGISTRY_KEY = 'latitude_offboarding_records';

// Past / offboarded employees must no longer receive office notifications, polls, announcements, or PMS alerts
function isActiveCurrentUser(user) {
  if (!user) return false;
  if (user.status === 'Inactive' || user.employmentStatus === 'past' || user.active === false) {
    return false;
  }

  try {
    const emailLower = (user.email || user.work_email || '').toLowerCase();
    const uid = user.id !== undefined && user.id !== null ? String(user.id) : null;
    const empId = user.employee_id !== undefined && user.employee_id !== null ? String(user.employee_id) : null;

    const rawEmps = localStorage.getItem(EMPLOYEES_REGISTRY_KEY);
    if (rawEmps) {
      const emps = JSON.parse(rawEmps);
      if (Array.isArray(emps)) {
        const matched = emps.find(
          (e) =>
            (emailLower && (e.email || '').toLowerCase() === emailLower) ||
            (uid && String(e.id) === uid) ||
            (empId && String(e.employee_id) === empId)
        );
        if (matched && (matched.status === 'Inactive' || matched.employmentStatus === 'past' || matched.active === false)) {
          return false;
        }
      }
    }

    const rawOff = localStorage.getItem(OFFBOARDING_REGISTRY_KEY);
    if (rawOff) {
      const offs = JSON.parse(rawOff);
      if (Array.isArray(offs)) {
        const offMatched = offs.find(
          (o) =>
            (emailLower && (o.email || '').toLowerCase() === emailLower) ||
            (uid && String(o.employeeId) === uid) ||
            (empId && String(o.employeeId) === empId)
        );
        if (offMatched) return false;
      }
    }
  } catch {
    // ignore storage read error
  }
  return true;
}

// Seed Initial Enterprise Notifications with precise, scannable main titles
export const DEFAULT_NOTIFICATIONS = [
  {
    id: 'notif-bday-1',
    type: 'birthday',
    title: "Rohan Verma's Birthday Tomorrow",
    message: "Tomorrow (Nov 26) is Rohan Verma's (DevOps Engineer) birthday. Send them your warm wishes!",
    targetRole: 'all',
    targetUserId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    actionUrl: '/overview',
    readBy: [],
    dismissedBy: [],
  },
  {
    id: 'notif-poll-1',
    type: 'poll',
    title: 'Poll: Workplace Schedule 2027',
    message: 'People Operations published a new poll on hybrid workplace flexibility. Cast your vote today.',
    targetRole: 'all',
    targetUserId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    actionUrl: '/polls',
    readBy: [],
    dismissedBy: [],
  },
  {
    id: 'notif-it-1',
    type: 'it_hardware',
    title: 'IT Hardware Needed: Rahul Desai',
    message: 'New joiner Rahul Desai (Full Stack Software Engineer) was onboarded. Allocate and hand over laptop, mouse, and keyboard.',
    targetRole: ['it_admin', 'it_officer', 'super_admin', 'cto'],
    targetUserId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
    actionUrl: '/it?tab=inventory',
    readBy: [],
    dismissedBy: [],
  },
  {
    id: 'notif-leave-1',
    type: 'leave_status',
    title: 'Leave Approved: Paid Time Off (2 Days)',
    message: 'Your Paid Time Off application (2 Days) has been reviewed and approved by HR Administration.',
    targetRole: 'all',
    targetUserId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 720).toISOString(),
    actionUrl: '/leaves',
    readBy: [],
    dismissedBy: [],
  },
];

// Helper to retrieve all stored notifications
export function getStoredNotifications() {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Failed to load notifications from storage', e);
  }
  saveStoredNotifications(DEFAULT_NOTIFICATIONS);
  return DEFAULT_NOTIFICATIONS;
}

// Helper to persist notifications
export function saveStoredNotifications(notifications) {
  try {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
  } catch (e) {
    console.error('Failed to save notifications to storage', e);
  }
}

function isNotificationVisibleToUser(notif, user) {
  if (!user || !isActiveCurrentUser(user)) return false;
  const userEmail = (user.email || '').toLowerCase();
  const userRole = user.role || 'employee';
  const candidateIds = [user.id, user.employee_id].filter((v) => v !== undefined && v !== null).map(String);

  // Exclude notifications dismissed/seen-and-closed by this user
  if (userEmail && Array.isArray(notif.dismissedBy) && notif.dismissedBy.includes(userEmail)) {
    return false;
  }

  // Direct user targeting
  if (notif.targetUserId) {
    const targetStr = String(notif.targetUserId).toLowerCase();
    return candidateIds.includes(String(notif.targetUserId)) || (userEmail && targetStr === userEmail);
  }

  // Role targeting
  if (!notif.targetRole || notif.targetRole === 'all') {
    return true;
  }
  if (Array.isArray(notif.targetRole)) {
    return notif.targetRole.includes(userRole);
  }
  return notif.targetRole === userRole;
}

// Get active (non-dismissed) notifications filtered for the currently logged-in current employee
export function getUserNotifications(user) {
  if (!user || !isActiveCurrentUser(user)) return [];
  const allNotifs = getStoredNotifications();

  const userEmail = (user.email || '').toLowerCase();

  return allNotifs
    .filter((notif) => isNotificationVisibleToUser(notif, user))
    .map((notif) => ({
      ...notif,
      isRead: Array.isArray(notif.readBy) && notif.readBy.includes(userEmail),
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

// Create and broadcast a new notification
export function createNotification({
  title,
  message,
  type = 'system', // 'it_hardware' | 'pms' | 'poll' | 'announcement' | 'leave_status' | 'birthday' | 'system'
  targetRole = 'all',
  targetUserId = null,
  actionUrl = '/',
  metadata = {},
}) {
  const current = getStoredNotifications();
  const newNotif = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    title,
    message,
    targetRole,
    targetUserId,
    actionUrl,
    metadata,
    createdAt: new Date().toISOString(),
    readBy: [],
    dismissedBy: [],
  };

  const updated = [newNotif, ...current].slice(0, 100);
  saveStoredNotifications(updated);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('latitude_notification_update', { detail: newNotif })
    );
  }

  return newNotif;
}

// Mark single notification as read by user
export function markNotificationAsRead(notifId, userEmail) {
  if (!userEmail) return;
  const cleanEmail = userEmail.toLowerCase();
  const current = getStoredNotifications();
  const updated = current.map((n) => {
    if (n.id === notifId) {
      const readBy = Array.isArray(n.readBy) ? [...n.readBy] : [];
      if (!readBy.includes(cleanEmail)) readBy.push(cleanEmail);
      return { ...n, readBy };
    }
    return n;
  });

  saveStoredNotifications(updated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('latitude_notification_update'));
  }
}

// Dismiss (remove from notification box) a single notification for this user (on click or X button)
export function dismissNotification(notifId, userEmail) {
  if (!userEmail) return;
  const cleanEmail = userEmail.toLowerCase();
  const current = getStoredNotifications();
  const updated = current.map((n) => {
    if (n.id === notifId) {
      const readBy = Array.isArray(n.readBy) ? [...n.readBy] : [];
      const dismissedBy = Array.isArray(n.dismissedBy) ? [...n.dismissedBy] : [];
      if (!readBy.includes(cleanEmail)) readBy.push(cleanEmail);
      if (!dismissedBy.includes(cleanEmail)) dismissedBy.push(cleanEmail);
      return { ...n, readBy, dismissedBy };
    }
    return n;
  });

  saveStoredNotifications(updated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('latitude_notification_update'));
  }
}

// Mark all visible notifications as read by user
export function markAllNotificationsAsRead(userEmail) {
  if (!userEmail) return;
  const cleanEmail = userEmail.toLowerCase();
  const current = getStoredNotifications();
  const updated = current.map((n) => {
    const readBy = Array.isArray(n.readBy) ? [...n.readBy] : [];
    if (!readBy.includes(cleanEmail)) readBy.push(cleanEmail);
    return { ...n, readBy };
  });

  saveStoredNotifications(updated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('latitude_notification_update'));
  }
}

// Dismiss all visible notifications for user
export function dismissAllNotifications(user) {
  if (!user?.email) return;
  const cleanEmail = user.email.toLowerCase();
  const current = getStoredNotifications();
  const updated = current.map((n) => {
    if (!isNotificationVisibleToUser(n, user)) return n;
    const readBy = Array.isArray(n.readBy) ? [...n.readBy] : [];
    const dismissedBy = Array.isArray(n.dismissedBy) ? [...n.dismissedBy] : [];
    if (!readBy.includes(cleanEmail)) readBy.push(cleanEmail);
    if (!dismissedBy.includes(cleanEmail)) dismissedBy.push(cleanEmail);
    return { ...n, readBy, dismissedBy };
  });

  saveStoredNotifications(updated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('latitude_notification_update'));
  }
}

// Automated Birthday Checker (runs once per day)
export function checkUpcomingBirthdays(employees = []) {
  try {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const lastCheck = localStorage.getItem(BIRTHDAY_CHECK_KEY);

    if (lastCheck === todayStr) return;

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomMonth = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const tomDay = String(tomorrow.getDate()).padStart(2, '0');
    const tomorrowMMDD = `${tomMonth}-${tomDay}`;

    const BIRTHDAY_ROSTER = {
      'rohan.verma': tomorrowMMDD,
      'ananya.joshi': '11-28',
      'priya.sharma': '12-05',
      'hardik.shah': '12-14',
      'aryan.patel': '08-15',
    };

    const existing = getStoredNotifications();

    (employees || []).forEach((emp) => {
      // Skip past / offboarded / inactive employees so birthday reminders only cover active current staff
      if (emp.status === 'Inactive' || emp.employmentStatus === 'past' || emp.active === false) {
        return;
      }
      const key = (emp.email || emp.name || '').split('@')[0].toLowerCase().replace(/\s+/g, '.');
      const bday = BIRTHDAY_ROSTER[key] || emp.birthday;

      if (bday && bday.endsWith(tomorrowMMDD)) {
        const preciseTitle = `${emp.name}'s Birthday Tomorrow`;
        const alreadyExists = existing.some(
          (n) => n.type === 'birthday' && n.title === preciseTitle && (n.createdAt || '').startsWith(todayStr)
        );
        if (!alreadyExists) {
          createNotification({
            title: preciseTitle,
            message: `Tomorrow (${tomorrow.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}) is ${emp.name}'s (${emp.job_title || 'Team Member'}) birthday. Wish them a great year ahead!`,
            type: 'birthday',
            targetRole: 'all',
            actionUrl: '/overview',
          });
        }
      }
    });

    localStorage.setItem(BIRTHDAY_CHECK_KEY, todayStr);
  } catch (e) {
    console.error('Failed to check upcoming birthdays', e);
  }
}
