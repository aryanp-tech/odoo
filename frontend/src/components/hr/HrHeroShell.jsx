import React from 'react';
import { RefreshCw } from 'lucide-react';

/**
 * Shared HR Hero container: single solid light-orange surface wrapping the page
 * title/sync bar and any KPI cards (rendered as crisp white cards inside).
 */
export default function HrHeroShell({ title, onSync, isLoading = false, children }) {
  return (
    <div className="bg-[#FDF1E6] rounded-3xl p-6 sm:p-7 text-[#0F172A] border border-[#F5D5B8] shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#0F172A]">
          {title}
        </h1>

        {onSync && (
          <button
            type="button"
            onClick={onSync}
            disabled={isLoading}
            title="Refresh live Odoo records"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 shadow-xs text-xs font-bold transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            <span>Sync HR Data</span>
          </button>
        )}
      </div>

      {children}
    </div>
  );
}
