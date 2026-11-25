// src/services/notificationService.js
// Enterprise Notification Center & Event Engine
// Handles: IT Hardware Handover Alerts, PMS Reviews, Polls/Announcements,
// Leave Approvals/Rejections, and Upcoming Birthday Announcements.

const NOTIFICATIONS_STORAGE_KEY = 'latitude_enterprise_notifications_v1';
const BIRTHDAY_CHECK_KEY = 'latitude_last_birthday_check';

// Seed Initial Enterprise Notifications
export const DEFAULT_NOTIFICATIONS = [
  {
    id: 'notif-bday-1',
    type: 'birthday',
    title: '🎂 Upcoming Birthday Tomorrow!',
    message: "Tomorrow (Nov 26) is Rohan Verma's (DevOps Engineer) birthday! Let's wish them a fantastic day ahead!",
    targetRole: 'all',
    targetUserId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(), // 35m ago
    actionUrl: '/directory',
    readBy: [],
  },
  {
    id: 'notif-pms-1',
    type: 'pms',
    title: '🏆 Q4 Performance Review Cycle Dispatched',
    message: 'HR has dispatched the Q4 Performance Review evaluation cycle. Please complete and submit your self-appraisal form before the due date.',
    targetRole: 'all',
    targetUserId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2h ago
    actionUrl: '/performance',
    readBy: [],
  },
  {
    id: 'notif-poll-1',
    type: 'poll',
    title: '📊 New Office Pulse Poll: Workplace Schedule 2027',
    message: 'People Operations has published a new poll regarding hybrid workplace flexibility. Review and cast your vote today!',
    targetRole: 'all',
    targetUserId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(), // 4h ago
    actionUrl: '/voting',
    readBy: [],
  },
  {
    id: 'notif-it-1',
    type: 'it_hardware',
    title: '💻 IT Device Allocation Needed: New Joiner',
    message: 'New joiner Rahul Desai (Full Stack Software Engineer, Software Engineering) was onboarded. Please allocate and handover available laptop, mouse, and keyboard.',
    targetRole: ['it_admin', 'it_officer', 'super_admin', 'cto'],
    targetUserId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 360).toISOString(), // 6h ago
    actionUrl: '/it',
    readBy: [],
  },
  {
    id: 'notif-leave-1',
    type: 'leave_status',
    title: '🏖️ Leave Request Approved by HR',
    message: 'Your recent Paid Time Off application (2 Days) has been reviewed and approved by HR Administration.',
    targetRole: 'all',
    targetUserId: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 720).toISOString(), // 12h ago
    actionUrl: '/leaves',
    readBy: [],
  },
];

// Helper to retrieve all stored notifications
export function getStoredNotifications() {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error('Failed to load notifications from storage', e);
  }
  // Initialize with seed notifications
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

// Get notifications filtered for the currently logged-in user
export function getUserNotifications(user) {
  const allNotifs = getStoredNotifications();
  if (!user) return [];

  const userEmail = (user.email || '').toLowerCase();
  const userRole = user.role || 'employee';
  const userId = user.id || user.employee_id;

  return allNotifs
    .filter((notif) => {
      // 1. Direct user targeting
      if (notif.targetUserId) {
        if (
          String(notif.targetUserId) === String(userId) ||
          String(notif.targetUserId).toLowerCase() === userEmail
        ) {
          return true;
        }
        return false;
      }

      // 2. Role targeting
      if (!notif.targetRole || notif.targetRole === 'all') {
        return true;
      }
      if (Array.isArray(notif.targetRole)) {
        return notif.targetRole.includes(userRole);
      }
      return notif.targetRole === userRole;
    })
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
  };

  const updated = [newNotif, ...current].slice(0, 100); // keep recent 100
  saveStoredNotifications(updated);

  // Dispatch live browser event for instant UI reaction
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
      if (!readBy.includes(cleanEmail)) {
        readBy.push(cleanEmail);
      }
      return { ...n, readBy };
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
    if (!readBy.includes(cleanEmail)) {
      readBy.push(cleanEmail);
    }
    return { ...n, readBy };
  });

  saveStoredNotifications(updated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('latitude_notification_update'));
  }
}

// Automated Birthday Checker (runs on app load)
// Checks if any employee has a birthday tomorrow and announces it to all employees!
export function checkUpcomingBirthdays(employees = []) {
  try {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const lastCheck = localStorage.getItem(BIRTHDAY_CHECK_KEY);

    // Run check once per calendar day
    if (lastCheck === todayStr) return;

    // Calculate tomorrow's month and day
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomMonth = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const tomDay = String(tomorrow.getDate()).padStart(2, '0');
    const tomorrowMMDD = `${tomMonth}-${tomDay}`;

    // Sample birthday roster for enterprise employees
    const BIRTHDAY_ROSTER = {
      'rohan.verma': tomorrowMMDD, // Rohan Verma always has a birthday tomorrow for live testing
      'ananya.joshi': '11-28',
      'priya.sharma': '12-05',
      'hardik.shah': '12-14',
      'aryan.patel': '08-15',
    };

    (employees || []).forEach((emp) => {
      const key = (emp.email || emp.name || '').split('@')[0].toLowerCase().replace(/\s+/g, '.');
      const bday = BIRTHDAY_ROSTER[key] || emp.birthday;

      if (bday && bday.endsWith(tomorrowMMDD)) {
        createNotification({
          title: `🎂 Tomorrow is ${emp.name}'s Birthday!`,
          message: `Tomorrow (${tomorrow.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}) is ${emp.name}'s (${emp.job_title || 'Team Member'}) birthday! Let's wish them a wonderful celebration and great year ahead!`,
          type: 'birthday',
          targetRole: 'all',
          actionUrl: '/directory',
        });
      }
    });

    localStorage.setItem(BIRTHDAY_CHECK_KEY, todayStr);
  } catch (e) {
    console.error('Failed to check upcoming birthdays', e);
  }
}
