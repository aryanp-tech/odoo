// src/pages/common/NotFoundPage.jsx
// Clean Strictly Light-Mode 404 & Redirect Fallback Page with Developer & IT Team SVG

import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, ArrowLeft, LifeBuoy, Terminal, ShieldCheck } from 'lucide-react';
import DevItIllustration from '../../components/common/DevItIllustration';
import { getStoredSession, isAuthenticated } from '../../services/authService';
import logoImg from '../../assets/images.png';

export default function NotFoundPage({
  code = '404',
  title = 'Page Not Found',
  message = "The page or module route you're looking for doesn't exist, was moved, or encountered a broken link.",
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const authed = isAuthenticated();
  const sessionUser = getStoredSession();
  const role = sessionUser?.role || 'employee';

  const getHomePath = () => {
    if (!authed) return '/login';
    if (role === 'super_admin' || role === 'cto') return '/admin';
    if (role === 'hr_admin' || role === 'hr_officer') return '/hr';
    if (role === 'it_admin' || role === 'it_officer') return '/it';
    return '/';
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] flex flex-col justify-between font-sans antialiased">
      {/* Light Top Header */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 sm:px-10 flex items-center justify-between shadow-2xs">
        <button
          type="button"
          onClick={() => navigate(getHomePath())}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <img
            src={logoImg}
            alt="LatitudeTechnoLabs"
            className="h-9 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <span className="text-sm font-black text-slate-900 tracking-tight">
            SquadFocus Portal
          </span>
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[11px] font-bold text-orange-700">
          <ShieldCheck size={13} />
          <span>IT Operations &amp; Route Guard</span>
        </div>
      </header>

      {/* Main 404 Form Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-2xl w-full bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/60 p-6 sm:p-10 text-center space-y-6 animate-in fade-in zoom-in-95 duration-150">
          {/* Developer & IT Team Illustration */}
          <div className="bg-gradient-to-b from-slate-50 to-white rounded-2xl border border-slate-100 p-4 sm:p-6">
            <DevItIllustration code={code} />
          </div>

          {/* 404 Status & Error Message */}
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-black tracking-wide uppercase">
              <Terminal size={13} />
              <span>Error {code}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {title}
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-lg mx-auto leading-relaxed">
              {message}
            </p>

            {location?.pathname && (
              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono text-[11px] text-slate-700">
                  Requested route: <strong className="text-slate-900">{location.pathname}</strong>
                </span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(getHomePath(), { replace: true })}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-sm shadow-orange-500/20 transition-all cursor-pointer"
            >
              <Home size={15} />
              <span>{authed ? 'Go to My Dashboard' : 'Go to Sign In'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs shadow-2xs transition-all cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>Go Back</span>
            </button>

            {authed && (
              <button
                type="button"
                onClick={() => navigate('/tickets?tab=new&dept=IT')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold text-xs transition-all cursor-pointer"
              >
                <LifeBuoy size={15} />
                <span>Report to IT Team</span>
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="h-12 bg-white border-t border-slate-200 px-6 flex items-center justify-center text-xs text-slate-400">
        &copy; 2026 LatitudeTechnoLabs. IT &amp; Engineering Support Portal.
      </footer>
    </div>
  );
}
