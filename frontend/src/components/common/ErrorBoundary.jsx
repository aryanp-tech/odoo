// src/components/common/ErrorBoundary.jsx
// React Error Boundary that catches runtime render errors and presents a clean recovery UI
// preventing blank/white screen crashes across portal modules

import React from 'react';
import { AlertTriangle, RefreshCw, Home, LogOut } from 'lucide-react';
import { logoutUser } from '../../services/authService';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught unhandled error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = '/';
  };

  handleSignOut = () => {
    logoutUser();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center p-6 font-sans antialiased text-slate-800">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200/80 p-8 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mb-5 shadow-2xs">
              <AlertTriangle size={28} />
            </div>

            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Something went wrong
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-2 leading-relaxed">
              An unexpected render issue occurred in this view. We have isolated the error to prevent an application-wide crash.
            </p>

            {this.state.error?.message && (
              <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-left font-mono text-[11px] text-slate-600 overflow-x-auto max-h-32">
                {this.state.error.message}
              </div>
            )}

            <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>Reload View</span>
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all cursor-pointer"
              >
                <Home size={14} />
                <span>Return to Home</span>
              </button>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={this.handleSignOut}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
              >
                <LogOut size={13} />
                <span>Sign in with another account</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
