// src/components/layout/Sidebar.jsx
// Executive dark sidebar with vibrant, colorful accent badges for LatitudeTechnoLabs

import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Users,
  User,
  Clock,
  CalendarCheck,
  FileSpreadsheet,
  FolderKanban,
  Award,
  LifeBuoy,
  LogOut,
  Shield,
  Megaphone,
  Laptop,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getStoredSession, logoutUser } from '../../services/authService';
import logoImg from '../../assets/images.png';

export default function Sidebar({ activeTab }) {
  const navigate = useNavigate();
  const location = useLocation();
  const sessionUser = getStoredSession() || {};
  const role = sessionUser?.role || 'employee';

  const isSuperAdmin = role === 'super_admin' || role === 'cto';
  const isHr = role === 'hr_admin' || role === 'hr_officer';
  const isIt = role === 'it_admin' || role === 'it_officer';

  // Multi-colored navigation roster where each module has its own vibrant color identity
  const navItems = [
    {
      id: 'home',
      label: isHr ? 'HR Portal' : isIt ? 'IT Portal' : 'Home',
      path: isSuperAdmin ? '/admin' : isHr ? '/hr' : isIt ? '/it' : '/',
      icon: isHr ? Shield : isIt ? Laptop : Home,
      color: isHr
        ? 'text-purple-400 bg-purple-500/15 group-hover:bg-purple-500/25'
        : isIt
        ? 'text-cyan-400 bg-cyan-500/15 group-hover:bg-cyan-500/25'
        : 'text-indigo-400 bg-indigo-500/15 group-hover:bg-indigo-500/25',
    },
    ...(isSuperAdmin
      ? [
          {
            id: 'hr-admin',
            label: 'HR Management',
            path: '/hr',
            icon: Shield,
            color: 'text-purple-400 bg-purple-500/15 group-hover:bg-purple-500/25',
          },
          {
            id: 'it-admin',
            label: 'IT Administration',
            path: '/it',
            icon: Laptop,
            color: 'text-cyan-400 bg-cyan-500/15 group-hover:bg-cyan-500/25',
          },
        ]
      : []),
    {
      id: 'employees',
      label: 'Employees',
      path: '/employees',
      icon: Users,
      color: 'text-emerald-400 bg-emerald-500/15 group-hover:bg-emerald-500/25',
    },
    {
      id: 'profile',
      label: 'My Profile',
      path: '/profile',
      icon: User,
      color: 'text-sky-400 bg-sky-500/15 group-hover:bg-sky-500/25',
    },
    {
      id: 'attendance',
      label: 'Attendance',
      path: '/attendance',
      icon: Clock,
      color: 'text-amber-400 bg-amber-500/15 group-hover:bg-amber-500/25',
    },
    {
      id: 'leaves',
      label: 'Leaves',
      path: '/leaves',
      icon: CalendarCheck,
      color: 'text-rose-400 bg-rose-500/15 group-hover:bg-rose-500/25',
    },
    {
      id: 'timesheets',
      label: 'Timesheets',
      path: '/timesheets',
      icon: FileSpreadsheet,
      color: 'text-blue-400 bg-blue-500/15 group-hover:bg-blue-500/25',
    },
    {
      id: 'projects',
      label: 'Projects',
      path: '/projects',
      icon: FolderKanban,
      color: 'text-teal-400 bg-teal-500/15 group-hover:bg-teal-500/25',
    },
    {
      id: 'performance',
      label: 'Performance',
      path: '/performance',
      icon: Award,
      color: 'text-orange-400 bg-orange-500/15 group-hover:bg-orange-500/25',
    },
    {
      id: 'polls',
      label: 'Office Polls & Announcements',
      path: '/polls',
      icon: Megaphone,
      color: 'text-pink-400 bg-pink-500/15 group-hover:bg-pink-500/25',
    },
    {
      id: 'helpdesk',
      label: 'Helpdesk',
      path: '/tickets',
      icon: LifeBuoy,
      color: 'text-red-400 bg-red-500/15 group-hover:bg-red-500/25',
    },
  ];

  const handleSignOut = () => {
    logoutUser();
  };

  const getIsActive = (item) => {
    if (activeTab) {
      if (item.id === 'home' && (activeTab === 'home' || activeTab === 'admin-overview' || activeTab === 'overview' || activeTab === 'hr-admin' || activeTab === 'hr' || activeTab === 'it-admin' || activeTab === 'it')) return true;
      if (item.id === 'hr-admin' && (activeTab === 'hr-admin' || activeTab === 'hr')) return true;
      if (item.id === 'it-admin' && (activeTab === 'it-admin' || activeTab === 'it')) return true;
      if (item.id === 'employees' && (activeTab === 'employees' || activeTab === 'directory' || activeTab === 'departments')) return true;
      if (item.id === 'helpdesk' && (activeTab === 'helpdesk' || activeTab === 'tickets')) return true;
      if (item.id === 'polls' && (activeTab === 'polls' || activeTab === 'voting' || activeTab === 'announcements')) return true;
      return activeTab === item.id;
    }
    if (item.path === '/admin') return location.pathname === '/admin';
    if (item.path === '/hr') return location.pathname === '/hr' || location.pathname.startsWith('/hr');
    if (item.path === '/it') return location.pathname === '/it' || location.pathname.startsWith('/it');
    if (item.path === '/') return location.pathname === '/' || location.pathname === '/overview';
    if (item.path === '/employees') return location.pathname.startsWith('/employees') || location.pathname.startsWith('/directory');
    return location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
  };

  return (
    <aside className="w-60 bg-[#0B0F19] text-slate-300 flex flex-col shrink-0 h-screen sticky top-0 z-30 select-none border-r border-[#1A2234] shadow-xl">
      {/* 1. Official Logo Branding Header */}
      <div 
        onClick={() => navigate(isSuperAdmin ? '/admin' : isHr ? '/hr' : isIt ? '/it' : '/')}
        className="h-16 px-5 flex items-center justify-start cursor-pointer hover:bg-white/5 transition-colors border-b border-[#1A2234]"
      >
        <img
          src={logoImg}
          alt="LatitudeTechnoLabs"
          className="h-10 sm:h-11 w-auto max-w-[180px] object-contain"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      </div>

      {/* 2. Main Navigation List with Multi-Colored Module Badges */}
      <div className="flex-1 py-4 px-3 overflow-y-auto space-y-1.5 custom-scrollbar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = getIsActive(item);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.path)}
              className={`group w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-all duration-150 cursor-pointer text-left ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold shadow-md shadow-indigo-950/60 ring-1 ring-white/20'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.07] font-semibold'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  isActive ? 'bg-white/20 text-white shadow-xs' : item.color
                }`}
              >
                <Icon size={15} strokeWidth={2.2} />
              </div>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Bottom Footer (User Mini Profile & Sign Out) */}
      <div className="p-3 border-t border-[#1A2234] bg-[#070A11]">
        <div className="flex items-center justify-between gap-2">
          <div 
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2 min-w-0 flex-1 hover:bg-white/5 p-1.5 rounded-xl transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
              {sessionUser.avatar_initials || 'AP'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-white truncate leading-tight">
                {sessionUser.name || 'User'}
              </div>
              <div className="text-[10px] text-slate-400 font-medium truncate leading-tight mt-0.5">
                {sessionUser.roleLabel || (isSuperAdmin ? 'Super Admin' : 'Standard Employee')}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out"
            className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
