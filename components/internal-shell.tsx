'use client';

import React, { useState } from 'react';
import { Sidebar } from './sidebar';
import { InternalHeader } from './internal-header';

export function InternalShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans antialiased text-slate-800">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-1 flex-col min-w-0">
        <InternalHeader onOpenSidebar={() => setSidebarOpen(true)} />
        <div className="flex-1 p-4 md:p-8 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
