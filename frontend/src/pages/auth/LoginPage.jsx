// src/pages/auth/LoginPage.jsx
// Clean Company Portal Light Theme Login Page

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Shield,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { loginUser, clearSession } from '../../services/authService';
import logoImg from '../../assets/images.png';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Clean up any stale session when landing on login and prevent back-button traversal into cached protected accounts
  useEffect(() => {
    clearSession();
    try {
      sessionStorage.clear();
      localStorage.removeItem('portal_employee_profile_v2');
      localStorage.removeItem('latitude_emp_break_state');
    } catch {}

    // Trap back button while on /login so user cannot re-enter previous session
    window.history.pushState(null, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    try {
      const res = await loginUser(email, password);
      if (res.success) {
        toast.success(`Welcome back, ${res.user.name}!`);

        const isSuperRole = res.user.role === 'super_admin' || res.user.role === 'cto';
        const isHrRole = res.user.role === 'hr_admin' || res.user.role === 'hr_officer';
        const isItRole = res.user.role === 'it_admin' || res.user.role === 'it_officer';
        const isDevOpsRole = res.user.role === 'devops';

        // HR, IT, DevOps, and Employees land on their personal Dashboard first so they can check-in/out and see their own attendance,
        // then switch to HR / IT / DevOps workspace modules cleanly from the sidebar.
        const defaultPath = isSuperRole ? '/admin' : '/';

        const requestedPath = location.state?.from?.pathname;
        const isAllowed = requestedPath && requestedPath !== '/login' && requestedPath !== '/' && (
          isSuperRole ||
          (isHrRole && (requestedPath.startsWith('/hr') || requestedPath.startsWith('/overview'))) ||
          (isItRole && (requestedPath.startsWith('/it') || requestedPath.startsWith('/assets') || requestedPath.startsWith('/overview'))) ||
          (isDevOpsRole && (requestedPath.startsWith('/devops') || requestedPath.startsWith('/overview'))) ||
          (!isSuperRole && !isHrRole && !isItRole && !isDevOpsRole && !requestedPath.startsWith('/admin') && !requestedPath.startsWith('/hr') && !requestedPath.startsWith('/it') && !requestedPath.startsWith('/devops'))
        );

        navigate(isAllowed ? requestedPath : defaultPath, { replace: true });
      } else {
        setErrorMsg(res.error || 'Authentication failed. Please check credentials.');
        toast.error(res.error || 'Login failed');
      }
    } catch {
      setErrorMsg('An unexpected authentication error occurred.');
      toast.error('Login error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-slate-800 flex flex-col justify-between font-sans antialiased">
      {/* 1. Header Navigation Bar */}
      <header className="h-16 bg-[#0F172A] border-b border-slate-800 px-6 sm:px-10 flex items-center justify-between shadow-xs sticky top-0 z-20">
        <div className="flex items-center">
          <img
            src={logoImg}
            alt="LatitudeTechnoLabs"
            className="h-10 sm:h-11 w-auto max-w-[190px] object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Shield size={14} className="text-orange-400" />
          <span className="font-semibold text-slate-300">Company Portal</span>
        </div>
      </header>

      {/* 2. Main Login Canvas */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-6">
        <div className="w-full max-w-md space-y-5">
          {/* Login Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-xl shadow-slate-200/60 space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Sign In
              </h2>
            </div>

            {/* Error Message Alert */}
            {errorMsg && (
              <div className="p-3 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-700 flex items-start gap-2.5 animate-in fade-in duration-150">
                <AlertCircle size={16} className="text-slate-500 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email or Username */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email or Username
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    name="identifier"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. admin or employee@test.com"
                    autoComplete="username"
                    required
                    className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 placeholder:text-slate-400 transition-all"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Password
                  </label>
                  <Link
                    to="/reset-password"
                    className="text-xs font-semibold text-orange-600 hover:text-orange-700 transition-colors"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 focus:outline-hidden focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 placeholder:text-slate-400 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer p-1"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Remember Me Checkbox */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                  />
                  <span>Keep me signed in on this device</span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 shadow-sm shadow-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* 3. Footer */}
      <footer className="h-12 bg-white border-t border-slate-200/80 px-6 flex items-center justify-center text-xs text-slate-400">
        &copy; 2026 LatitudeTechnoLabs. All rights reserved.
      </footer>
    </div>
  );
}
