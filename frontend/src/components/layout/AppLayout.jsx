// src/components/layout/AppLayout.jsx
// Persistent application shell keeping the Sidebar mounted and unchanged across all route transitions.

import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { PersistentLayoutContext } from './layoutContext';

function ModuleLoader() {
  return (
    <div className="flex-1 min-h-full bg-[#F3F4F6] flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-2.5">
        <div className="w-8 h-8 border-3 border-orange-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-500">Loading Module...</span>
      </div>
    </div>
  );
}

export default function AppLayout() {
  return (
    <div className="flex h-screen w-full bg-[#F3F4F6] overflow-hidden">
      {/* Persistent Sidebar stays mounted as-is across all sidebar option clicks */}
      <Sidebar />

      <div className="flex-1 min-w-0 h-screen overflow-y-auto flex flex-col">
        <PersistentLayoutContext.Provider value={true}>
          <Suspense fallback={<ModuleLoader />}>
            <Outlet />
          </Suspense>
        </PersistentLayoutContext.Provider>
      </div>
    </div>
  );
}
