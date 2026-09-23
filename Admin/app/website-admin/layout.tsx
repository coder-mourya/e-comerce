"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { WebsiteProvider, useWebsiteContext } from '@/config/WebsiteContext';
import { WebsiteAdminSidebar } from '@/components/website-admin/WebsiteAdminSidebar';
import { WebsiteSwitcher } from '@/components/admin/WebsiteSwitcher';
import { usePermission } from '@/hooks/usePermission';
import { Loader2, Bell, Search, User } from 'lucide-react';
import { Button } from '@/components/ui/button';

function WebsiteAdminLayoutContent({ children }: { children: React.ReactNode }) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const { activeWebsite, loading } = useWebsiteContext();
  const { user } = usePermission();

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsSidebarCollapsed(true);
      } else {
        setIsSidebarCollapsed(false);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="flex h-screen bg-slate-50 relative overflow-hidden font-sans">
      <WebsiteAdminSidebar
        collapsed={isSidebarCollapsed}
        onNavigate={() => {
          if (window.innerWidth < 1024) {
            setIsSidebarCollapsed(true);
          }
        }}
      />
      {!isSidebarCollapsed && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden animate-in fade-in duration-200"
          onClick={() => setIsSidebarCollapsed(true)}
        />
      )}
      <div className="flex flex-1 flex-col overflow-hidden w-full">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between shrink-0 shadow-xs z-10">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="lg:hidden p-1.5 h-8 w-8 text-slate-500"
            >
              <span className="sr-only">Toggle Sidebar</span>
              ☰
            </Button>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                Website Admin
              </span>
              {activeWebsite && (
                <span className="text-sm font-semibold text-slate-700 hidden sm:inline-block">
                  / {activeWebsite.name}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-slate-600">
              <span className="text-xs font-semibold text-slate-500 mr-2">{user?.name || user?.email}</span>
              <div className="h-8 w-8 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold text-xs">
                {user?.name?.charAt(0) || 'A'}
              </div>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function WebsiteAdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated } = usePermission();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="text-sm text-slate-500 font-medium">Loading Website Admin...</p>
        </div>
      </div>
    );
  }

  return (
    <WebsiteProvider>
      <WebsiteAdminLayoutContent>{children}</WebsiteAdminLayoutContent>
    </WebsiteProvider>
  );
}
