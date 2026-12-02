// src/components/common/ErrorBoundary.jsx
// React Error Boundary that catches runtime render errors and presents a clean light-mode IT recovery UI

import React from 'react';
import { Terminal } from 'lucide-react';
import DevItIllustration from './DevItIllustration';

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

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F3F4F6] flex items-center justify-center p-4 sm:p-8 font-sans antialiased text-[#0f172a]">
          <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-200 p-6 sm:p-10 text-center space-y-6">
            <div className="bg-gradient-to-b from-slate-50 to-white rounded-2xl border border-slate-100 p-4 sm:p-6">
              <DevItIllustration code="ERR" />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-800 text-xs font-black tracking-wide uppercase">
                <Terminal size={13} />
                <span>Application Recovery</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Something Went Wrong
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-lg mx-auto leading-relaxed">
                Our engineering guard isolated an unexpected issue in this view to keep your session safe. You can reload or return to your portal dashboard.
              </p>
            </div>

            {this.state.error?.message && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-left font-mono text-[11px] text-slate-700 overflow-x-auto max-h-32">
                {this.state.error.message}
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
