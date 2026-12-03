// src/routes/index.jsx
// Production route tree with code splitting (React.lazy & Suspense) and Route Protection

import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import AppLayout from '../components/layout/AppLayout';
import { useSessionUser } from '../hooks/useSidebarPersistence';

// Public Authentication Pages
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage'));
const NotFoundPage = lazy(() => import('../pages/common/NotFoundPage'));

// Super Admin Pages
const SuperAdminDashboardPage = lazy(() => import('../pages/superadmin/SuperAdminDashboardPage'));
const EmployeeManagementPage = lazy(() => import('../pages/superadmin/EmployeeManagementPage'));
const BiometricSyncPage = lazy(() => import('../pages/superadmin/BiometricSyncPage'));
const HrAdminPage = lazy(() => import('../pages/hr/HrAdminPage'));
const ItAdminPage = lazy(() => import('../pages/it/ItAdminPage'));
const DevOpsPage = lazy(() => import('../pages/devops/DevOpsPage'));

// Code-split pages for high performance and reduced initial bundle footprint
const EmployeeDashboardPage = lazy(() => import('../pages/employee/EmployeeDashboardPage'));
const ProfilePage = lazy(() => import('../pages/employee/ProfilePage'));
const AttendancePage = lazy(() => import('../pages/employee/AttendancePage'));
const ProjectsPage = lazy(() => import('../pages/employee/ProjectsPage'));
const TimesheetsPage = lazy(() => import('../pages/employee/TimesheetsPage'));
const LeavesPage = lazy(() => import('../pages/employee/LeavesPage'));
const PerformancePage = lazy(() => import('../pages/employee/PerformancePage'));
const TeamReviewsPage = lazy(() => import('../pages/employee/TeamReviewsPage'));
const AssetsPage = lazy(() => import('../pages/employee/AssetsPage'));
const TicketsPage = lazy(() => import('../pages/employee/TicketsPage'));
const VotingPage = lazy(() => import('../pages/employee/VotingPage'));

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#F3F4F6] flex items-center justify-center">
      <div className="flex flex-col items-center gap-2.5">
        <div className="w-8 h-8 border-3 border-orange-600 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-xs font-semibold text-slate-500">Loading Module...</span>
      </div>
    </div>
  );
}

// Role-aware root dashboard dispatcher
// Every staff member (Employee, HR, IT, DevOps) has their own personal Dashboard first for attendance & logs;
// executive governance (Super Admin / CTO) opens /admin while still having access to /overview.
function RootDashboard() {
  const sessionUser = useSessionUser();
  const role = sessionUser?.role || 'employee';

  if (role === 'super_admin' || role === 'cto') {
    return <Navigate to="/admin" replace />;
  }
  return <EmployeeDashboardPage />;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public Authentication Routes (No Sidebar) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/forgot-password" element={<Navigate to="/reset-password" replace />} />

        {/* Protected Operational Modules with Persistent Sidebar Layout */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<RootDashboard />} />
          <Route path="/overview" element={<EmployeeDashboardPage />} />
          <Route path="/my-dashboard" element={<EmployeeDashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/timesheets" element={<TimesheetsPage />} />
          <Route path="/project-timesheets" element={<Navigate to="/timesheets" replace />} />
          <Route path="/leaves" element={<LeavesPage />} />
          <Route path="/performance" element={<PerformancePage />} />
          <Route
            path="/team-reviews"
            element={
              <ProtectedRoute allowedRoles={['project_manager', 'team_lead', 'cto', 'super_admin']}>
                <TeamReviewsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/assets" element={<AssetsPage />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/helpdesk" element={<Navigate to="/tickets" replace />} />
          <Route path="/infrastructure" element={<Navigate to="/tickets" replace />} />
          <Route path="/polls" element={<VotingPage />} />
          <Route path="/voting" element={<Navigate to="/polls" replace />} />
          <Route path="/announcements" element={<Navigate to="/polls" replace />} />
          <Route path="/office-polls" element={<Navigate to="/polls" replace />} />
          <Route path="/settings" element={<Navigate to="/profile" replace />} />

          {/* Super Admin Management Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'cto']}>
                <SuperAdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/employees"
            element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <EmployeeManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/biometric"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'cto']}>
                <BiometricSyncPage />
              </ProtectedRoute>
            }
          />

          {/* HR Administration Routes */}
          <Route
            path="/hr"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'hr_admin', 'hr_officer']}>
                <HrAdminPage />
              </ProtectedRoute>
            }
          />
          <Route path="/hr/dashboard" element={<Navigate to="/hr?tab=dashboard" replace />} />
          <Route path="/hr-dashboard" element={<Navigate to="/hr?tab=dashboard" replace />} />
          <Route path="/hr-admin" element={<Navigate to="/hr" replace />} />
          <Route path="/admin/hr" element={<Navigate to="/hr" replace />} />

          {/* IT Administration Routes */}
          <Route
            path="/it"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'cto', 'it_admin', 'it_officer']}>
                <ItAdminPage />
              </ProtectedRoute>
            }
          />
          <Route path="/it-admin" element={<Navigate to="/it" replace />} />
          <Route path="/admin/it" element={<Navigate to="/it" replace />} />

          {/* DevOps & Cloud Infrastructure Routes */}
          <Route
            path="/devops"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'cto', 'devops']}>
                <DevOpsPage />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* 404 & Wildcard Fallback */}
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
