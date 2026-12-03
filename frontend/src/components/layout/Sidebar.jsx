// src/components/layout/Sidebar.jsx
// Clean, role-aware sidebar: Top Personal Dashboard -> Role Perspective Workspace -> General Self-Service Options

import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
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
  UserCheck,
  Users,
  BarChart3,
  Vote,
  UserPlus,
  Boxes,
  Terminal,
  Server,
  LayoutDashboard,
  Fingerprint,
} from 'lucide-react';
import { logoutUser } from '../../services/authService';
import { useSidebarScroll, useSessionUser } from '../../hooks/useSidebarPersistence';
import { useIsInsideAppLayout } from './layoutContext';
import logoImg from '../../assets/images.png';

export default function Sidebar({ activeTab }) {
  const isInsideAppLayout = useIsInsideAppLayout();
  const navigate = useNavigate();
  const location = useLocation();
  const sessionUser = useSessionUser();
  const { scrollContainerRef, handleScroll } = useSidebarScroll(`${location.pathname}${location.search}`);

  // When rendered inside persistent AppLayout shell, the top-level Sidebar handles navigation cleanly
  if (isInsideAppLayout) {
    return null;
  }

  const role = sessionUser?.role || 'employee';

  const isSuperAdmin = role === 'super_admin' || role === 'cto';
  const isHr = role === 'hr_admin' || role === 'hr_officer';
  const isIt = role === 'it_admin' || role === 'it_officer';
  const isDevOps = role === 'devops';

  // 1. TOP MAIN OPTION: Everyone (Employee, HR, IT, DevOps) has their own Dashboard first for Clock-In/Out & personal attendance
  const topPersonalItems = [
    {
      id: 'overview',
      label: 'My Dashboard',
      path: '/overview',
      icon: Home,
      color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
    },
    ...(isSuperAdmin
      ? [
          {
            id: 'super-admin',
            label: 'Super Admin Control',
            path: '/admin',
            icon: Shield,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          ...(role === 'super_admin'
            ? [
                {
                  id: 'admin-employees',
                  label: 'Employee Management',
                  path: '/admin/employees',
                  icon: Users,
                  color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
                },
                {
                  id: 'admin-biometric',
                  label: 'Biometric Sync',
                  path: '/admin/biometric',
                  icon: Fingerprint,
                  color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
                },
              ]
            : []),
        ]
      : []),
  ];

  // 2. ROLE PERSPECTIVE WORKSPACES (Moved cleanly into Sidebar — no cluttered multi-row page tabs!)
  const hrWorkspaceItems =
    isHr || isSuperAdmin
      ? [
          {
            id: 'hr-dashboard',
            label: 'HR Dashboard',
            path: '/hr?tab=dashboard',
            icon: LayoutDashboard,
            color: 'text-orange-400 bg-orange-500/15 group-hover:bg-orange-500/25',
          },
          {
            id: 'hr-attendance',
            label: 'Team Attendance',
            path: '/hr?tab=attendance',
            icon: Clock,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'hr-analytics',
            label: 'Workforce Analytics',
            path: '/hr?tab=analytics',
            icon: BarChart3,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'hr-leaves',
            label: 'Leave & WFH Approvals',
            path: '/hr?tab=leaves',
            icon: CalendarCheck,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'hr-polls',
            label: 'Office Polls & News',
            path: '/hr?tab=polls',
            icon: Vote,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'hr-pms',
            label: 'PMS Form & Appraisals',
            path: '/hr?tab=pms',
            icon: Award,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'hr-employees',
            label: 'Current & Past Employees',
            path: '/hr?tab=employees',
            icon: UserCheck,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'hr-profiles',
            label: 'Employee Profiles',
            path: '/hr?tab=profiles',
            icon: Users,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'hr-tickets',
            label: 'HR Support Tickets',
            path: '/hr?tab=tickets',
            icon: LifeBuoy,
            color: 'text-slate-300 bg-slate-500 group-hover:bg-slate-500',
          },
          {
            id: 'hr-onboarding',
            label: 'Onboarding & Offboarding',
            path: '/hr?tab=onboarding',
            icon: UserPlus,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
        ]
      : [];

  const itWorkspaceItems =
    isIt || isSuperAdmin
      ? [
          {
            id: 'it-dashboard',
            label: 'IT Dashboard',
            path: '/it?tab=dashboard',
            icon: LayoutDashboard,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'it-tickets',
            label: 'IT Helpdesk & Tickets',
            path: '/it?tab=tickets',
            icon: Laptop,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'it-inventory',
            label: 'Hardware & Inventory',
            path: '/it?tab=inventory',
            icon: Boxes,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'it-employees',
            label: 'Employee Equipment',
            path: '/it?tab=employees',
            icon: UserCheck,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
        ]
      : [];

  const devopsWorkspaceItems =
    isDevOps || isSuperAdmin
      ? [
          {
            id: 'devops-tickets',
            label: 'DevOps & Access Queue',
            path: '/devops?tab=tickets',
            icon: Terminal,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
          {
            id: 'devops-infra',
            label: 'Cloud & Infrastructure',
            path: '/devops?tab=infra',
            icon: Server,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
        ]
      : [];

  // 3. ALL OTHER PERSONAL SELF-SERVICE MODULES (Below role options)
  const isManagerOrLead = ['project_manager', 'team_lead', 'cto', 'super_admin'].includes(role);
  const selfServiceItems = [
    ...(isManagerOrLead
      ? [
          {
            id: 'team-reviews',
            label: 'Team PMS & Approvals',
            path: '/team-reviews',
            icon: UserCheck,
            color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
          },
        ]
      : []),
    {
      id: 'attendance',
      label: 'My Attendance',
      path: '/attendance',
      icon: Clock,
      color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
    },
    {
      id: 'leaves',
      label: 'My Leaves',
      path: '/leaves',
      icon: CalendarCheck,
      color: 'text-slate-300 bg-slate-500 group-hover:bg-slate-500',
    },
    {
      id: 'timesheets',
      label: 'Timesheets',
      path: '/timesheets',
      icon: FileSpreadsheet,
      color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
    },
    {
      id: 'projects',
      label: 'Projects',
      path: '/projects',
      icon: FolderKanban,
      color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
    },
    {
      id: 'performance',
      label: 'Performance',
      path: '/performance',
      icon: Award,
      color: 'text-orange-400 bg-orange-500/15 group-hover:bg-orange-500/25',
    },
    {
      id: 'assets',
      label: 'My Equipment',
      path: '/assets',
      icon: Laptop,
      color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
    },
    {
      id: 'polls',
      label: 'Polls & Announcements',
      path: '/polls',
      icon: Megaphone,
      color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
    },
    {
      id: 'helpdesk',
      label: 'Helpdesk Tickets',
      path: '/tickets',
      icon: LifeBuoy,
      color: 'text-slate-300 bg-slate-500 group-hover:bg-slate-500',
    },
    {
      id: 'profile',
      label: 'My Profile',
      path: '/profile',
      icon: User,
      color: 'text-orange-400 bg-orange-500 group-hover:bg-orange-500',
    },
  ];

  const getIsActive = (item) => {
    const search = new URLSearchParams(location.search);
    const currentTabParam = search.get('tab');

    if (item.id === 'overview') {
      return location.pathname === '/' || location.pathname === '/overview' || location.pathname === '/my-dashboard' || activeTab === 'overview' || activeTab === 'home';
    }
    if (item.id === 'super-admin') {
      return location.pathname === '/admin';
    }
    if (item.id === 'admin-employees') {
      return location.pathname === '/admin/employees';
    }
    if (item.id === 'admin-biometric') {
      return location.pathname === '/admin/biometric';
    }
    if (item.id === 'team-reviews') {
      return location.pathname === '/team-reviews';
    }
    if (item.id.startsWith('hr-')) {
      const targetTab = item.id.replace('hr-', '');
      if (location.pathname === '/hr') {
        return (currentTabParam || 'dashboard') === targetTab;
      }
      return false;
    }
    if (item.id.startsWith('it-')) {
      const targetTab = item.id.replace('it-', '');
      if (location.pathname === '/it') {
        return (currentTabParam || 'dashboard') === targetTab;
      }
      return false;
    }
    if (item.id.startsWith('devops-')) {
      const targetTab = item.id.replace('devops-', '');
      if (location.pathname === '/devops') {
        return (currentTabParam || 'tickets') === targetTab;
      }
      return false;
    }

    if (item.id === 'helpdesk') return location.pathname.startsWith('/tickets') || location.pathname.startsWith('/helpdesk');
    if (item.id === 'polls') return location.pathname.startsWith('/polls') || location.pathname.startsWith('/voting');
    return location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
  };

  const renderSection = (title, items) => {
    if (!items || items.length === 0) return null;
    return (
      <div className="space-y-1">
        {title && (
          <div className="px-3 pt-2.5 pb-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
            {title}
          </div>
        )}
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = getIsActive(item);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.path)}
              className={`group w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-all duration-150 cursor-pointer text-left ${
                isActive
                  ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white font-bold shadow-md shadow-orange-950/35 ring-1 ring-white/15'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.06] font-semibold'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  isActive
                    ? 'bg-white/20 text-white shadow-xs'
                    : 'bg-white/[0.06] text-slate-300 group-hover:bg-orange-500/20 group-hover:text-orange-300'
                }`}
              >
                <Icon size={15} strokeWidth={2.2} />
              </div>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <aside className="w-60 bg-[#0F172A] text-slate-300 flex flex-col shrink-0 h-screen sticky top-0 z-30 select-none border-r border-slate-800 shadow-xl">
      {/* 1. Official Logo Branding Header */}
      <div
        onClick={() => navigate(isSuperAdmin ? '/admin' : '/overview')}
        className="h-16 px-5 flex items-center justify-start cursor-pointer hover:bg-white/5 transition-colors border-b border-slate-800"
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

      {/* 2. Sectioned Navigation List */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 py-3 px-3 overflow-y-auto space-y-2 custom-scrollbar"
      >
        {renderSection(null, topPersonalItems)}
        {renderSection('HR Workspace', hrWorkspaceItems)}
        {renderSection('IT Workspace', itWorkspaceItems)}
        {renderSection('DevOps Workspace', devopsWorkspaceItems)}
        {renderSection('My Workspace & Modules', selfServiceItems)}
      </div>

      {/* 3. Bottom Footer (User Mini Profile & Sign Out) */}
      <div className="p-3 border-t border-slate-800 bg-[#0B1120]">
        <div className="flex items-center justify-between gap-2">
          <div
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2 min-w-0 flex-1 hover:bg-white/5 p-1.5 rounded-xl transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-orange-500 to-orange-500 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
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
            onClick={() => logoutUser()}
            title="Sign Out"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-300 hover:bg-slate-500 transition-colors cursor-pointer shrink-0"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
