// src/components/layout/TopNavbar.jsx
// Clean Top Navigation Header with Live Enterprise Notification Center & User Profile

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Bell,
  User,
  LogOut,
  ChevronDown,
  ShieldAlert,
  Users,
  Laptop,
  Award,
  Vote,
  CalendarCheck,
  Cake,
  CheckCheck,
  ArrowRight,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getStoredSession, logoutUser } from '../../services/authService';
import {
  getUserNotifications,
  dismissNotification,
  dismissAllNotifications,
  checkUpcomingBirthdays,
} from '../../services/notificationService';
import { getAllEmployees } from '../../services/employeeService';

export default function TopNavbar({ user }) {
  const navigate = useNavigate();
  const sessionUser = user || getStoredSession() || {};
  
  // User profile dropdown state
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Notifications state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState('all'); // 'all' | 'unread' | 'it' | 'hr'
  const notifRef = useRef(null);
  const [notifications, setNotifications] = useState([]);

  // Load and refresh notifications
  const reloadNotifications = () => {
    if (sessionUser && sessionUser.email) {
      const list = getUserNotifications(sessionUser);
      setNotifications(list);
    }
  };

  useEffect(() => {
    // Check birthdays once
    try {
      const emps = getAllEmployees();
      checkUpcomingBirthdays(emps);
    } catch (e) {
      console.warn('Birthday check skipped:', e);
    }

    reloadNotifications();

    // Listen to notification update events
    const handleUpdate = () => reloadNotifications();
    window.addEventListener('latitude_notification_update', handleUpdate);
    return () => window.removeEventListener('latitude_notification_update', handleUpdate);
  }, [sessionUser?.email, sessionUser?.role]);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = () => {
    logoutUser();
  };

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.isRead).length;
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (notifFilter === 'unread') return !n.isRead;
      if (notifFilter === 'it') return n.type === 'it_hardware';
      if (notifFilter === 'hr') return ['pms', 'poll', 'announcement', 'leave_status', 'birthday'].includes(n.type);
      return true;
    });
  }, [notifications, notifFilter]);

  const handleNotificationClick = (notif) => {
    dismissNotification(notif.id, sessionUser.email);
    setNotifOpen(false);
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    }
  };

  const handleDismissNotification = (e, notifId) => {
    e.stopPropagation();
    dismissNotification(notifId, sessionUser.email);
  };

  const handleClearAllNotifications = () => {
    dismissAllNotifications(sessionUser);
    toast.success('All notifications cleared');
  };

  // Helper for notification type icons & restrained company palette
  const getNotifMeta = (type) => {
    switch (type) {
      case 'it_hardware':
        return {
          icon: Laptop,
          bg: 'bg-orange-50 text-orange-700 border-orange-200',
          label: 'IT Depot',
        };
      case 'pms':
        return {
          icon: Award,
          bg: 'bg-orange-50 text-orange-700 border-orange-200',
          label: 'Performance',
        };
      case 'poll':
      case 'announcement':
        return {
          icon: Vote,
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          label: 'People Pulse',
        };
      case 'leave_status':
        return {
          icon: CalendarCheck,
          bg: 'bg-orange-50 text-orange-700 border-orange-200',
          label: 'Time Off',
        };
      case 'birthday':
        return {
          icon: Cake,
          bg: 'bg-orange-50 text-orange-600 border-orange-200',
          label: 'Celebration',
        };
      default:
        return {
          icon: Bell,
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          label: 'System',
        };
    }
  };

  // Relative time formatter
  const formatRelativeTime = (isoString) => {
    if (!isoString) return 'Just now';
    const diffMs = Date.now() - new Date(isoString).getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays}d ago`;
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200/80 px-6 sm:px-8 flex items-center justify-end gap-3 sm:gap-4 sticky top-0 z-20 shadow-2xs">
      {/* 1. Notifications Bell & Center Drawer */}
      <div className="relative" ref={notifRef}>
        <button
          type="button"
          title="Enterprise Notifications Center"
          onClick={() => setNotifOpen((prev) => !prev)}
          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all relative cursor-pointer ${
            notifOpen
              ? 'bg-orange-50 border-orange-300 text-orange-700 ring-2 ring-orange-200'
              : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Bell size={17} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-orange-600 text-[9.5px] font-black text-white shadow-xs">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Notifications Dropdown Drawer */}
        {notifOpen && (
          <div className="absolute right-0 mt-2.5 w-[360px] sm:w-[420px] bg-white rounded-3xl shadow-2xl border border-slate-200/90 py-3 z-50 animate-in fade-in zoom-in-95 duration-100 overflow-hidden text-slate-900 font-sans">
            {/* Header */}
            <div className="px-5 pb-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                    {unreadCount} unread
                  </span>
                )}
              </div>

              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllNotifications}
                  className="text-[11px] font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <CheckCheck size={13} />
                  <span>Clear all</span>
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto bg-slate-50/50">
              {[
                { id: 'all', label: 'All', count: notifications.length },
                { id: 'unread', label: 'Unread', count: unreadCount },
                {
                  id: 'it',
                  label: 'IT Hardware',
                  count: notifications.filter((n) => n.type === 'it_hardware').length,
                },
                {
                  id: 'hr',
                  label: 'HR & PMS',
                  count: notifications.filter((n) =>
                    ['pms', 'poll', 'announcement', 'leave_status', 'birthday'].includes(n.type)
                  ).length,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setNotifFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 ${
                    notifFilter === tab.id
                      ? 'bg-orange-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`text-[9px] px-1 py-0.2 rounded ${
                        notifFilter === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Notification List */}
            <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
              {filteredNotifications.length === 0 ? (
                <div className="py-12 px-6 text-center text-slate-400">
                  <Bell size={28} className="mx-auto mb-2 text-slate-300 stroke-1" />
                  <p className="text-xs font-bold text-slate-700">No notifications to display</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {notifFilter === 'unread'
                      ? 'You are all caught up on all alerts!'
                      : 'All team activity and system updates will appear here.'}
                  </p>
                </div>
              ) : (
                filteredNotifications.map((notif) => {
                  const meta = getNotifMeta(notif.type);
                  const Icon = meta.icon;

                  return (
                    <div
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className={`p-3.5 px-5 transition-colors cursor-pointer flex items-start gap-3 group relative ${
                        notif.isRead
                          ? 'bg-white hover:bg-slate-50/80 text-slate-600'
                          : 'bg-orange-50/35 hover:bg-orange-50/65 text-slate-900 font-medium'
                      }`}
                    >
                      {/* Unread orange dot indicator */}
                      {!notif.isRead && (
                        <span className="w-2 h-2 rounded-full bg-orange-600 absolute left-2 top-5 shrink-0" />
                      )}

                      {/* Notification Icon Badge */}
                      <div
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs mt-0.5 ${meta.bg}`}
                      >
                        <Icon size={16} />
                      </div>

                      {/* Content */}
                      <div className="min-w-0 flex-1 pr-6">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs truncate ${
                              notif.isRead ? 'font-semibold text-slate-800' : 'font-bold text-slate-900'
                            }`}
                          >
                            {notif.title}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap shrink-0">
                            {formatRelativeTime(notif.createdAt)}
                          </span>
                        </div>

                        <p className="text-[11.5px] text-slate-600 leading-snug mt-0.5 line-clamp-2">
                          {notif.message}
                        </p>

                        <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold border border-slate-200/80">
                            {meta.label}
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-orange-600 group-hover:translate-x-0.5 transition-transform">
                            <span>Open details</span>
                            <ArrowRight size={10} />
                          </span>
                        </div>
                      </div>

                      {/* Dismiss (Cross) Button */}
                      <button
                        type="button"
                        title="Dismiss notification"
                        aria-label="Dismiss notification"
                        onClick={(e) => handleDismissNotification(e, notif.id)}
                        className="absolute right-3 top-3 w-6 h-6 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-orange-50 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. User Profile with Dropdown */}
      <div className="relative pl-1 sm:pl-2" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer group text-left"
        >
          {sessionUser?.photo ? (
            <img
              src={sessionUser.photo}
              alt={sessionUser.name}
              className="w-9 h-9 rounded-full object-cover shadow-xs shrink-0 ring-2 ring-orange-200"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
              {sessionUser?.avatar_initials || sessionUser?.name?.slice(0, 2)?.toUpperCase() || 'U'}
            </div>
          )}
          <div className="hidden sm:block text-left">
            <div className="text-xs font-bold text-slate-900 leading-tight flex items-center gap-1.5">
              <span>{sessionUser?.name || 'User'}</span>
              <ChevronDown
                size={12}
                className={`text-slate-400 transition-transform duration-200 ${
                  dropdownOpen ? 'rotate-180 text-orange-600' : ''
                }`}
              />
            </div>
            {sessionUser?.job_title && (
              <div className="text-[11px] font-semibold text-slate-400 leading-tight mt-0.5 truncate max-w-[160px]">
                {sessionUser.job_title}
              </div>
            )}
          </div>
        </button>

        {/* Dropdown Menu */}
        {dropdownOpen && (
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
            {/* User Info Header */}
            <div className="px-4 py-3 border-b border-slate-100">
              <div className="text-xs font-bold text-slate-900 truncate">
                {sessionUser?.name || 'User'}
              </div>
              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                {sessionUser?.email || ''}
              </div>
              {sessionUser?.roleLabel && (
                <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-[10px] font-bold text-orange-700">
                  <span>{sessionUser.roleLabel}</span>
                </div>
              )}
            </div>

            {/* Menu Links */}
            <div className="py-1">
              {sessionUser?.role === 'super_admin' && (
                <>
                  <Link
                    to="/admin"
                    onClick={() => setDropdownOpen(false)}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 transition-colors"
                  >
                    <ShieldAlert size={15} className="text-orange-600" />
                    <span>Executive Dashboard</span>
                  </Link>
                  <Link
                    to="/admin/employees"
                    onClick={() => setDropdownOpen(false)}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-orange-600 transition-colors"
                  >
                    <Users size={15} className="text-slate-400" />
                    <span>Manage Workforce</span>
                  </Link>
                  <div className="my-1 border-t border-slate-100" />
                </>
              )}
              <Link
                to="/profile"
                onClick={() => setDropdownOpen(false)}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-orange-600 transition-colors"
              >
                <User size={15} className="text-slate-400" />
                <span>My Profile</span>
              </Link>
            </div>

            {/* Sign Out Button */}
            <div className="pt-1 border-t border-slate-100">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-orange-50 transition-colors text-left cursor-pointer"
              >
                <LogOut size={15} className="text-slate-500" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
