"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/admin/sidebar';
import { Header } from '@/components/admin/header';
import { usePermission } from '@/hooks/usePermission';
import { Loader2, AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ChangePasswordModal } from '@/components/admin/ChangePasswordModal';

import { DashboardHeaderProvider, useDashboardHeader } from '@/components/admin/dashboardHeaderContext';

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const { title, hasSync, onSyncRef, syncing, headerExtra } = useDashboardHeader();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const { user } = usePermission();
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [bannerOpen, setBannerOpen] = useState(false);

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

  useEffect(() => {
    if (user && user.hasChangedTemporaryPassword === false && user.userType !== 'ADMIN') {
      const dismissed = sessionStorage.getItem('dismiss_temp_pass_banner');
      if (!dismissed) {
        setBannerOpen(true);
      }
    } else {
      setBannerOpen(false);
    }
  }, [user]);

  const handleSyncClick = () => {
    if (onSyncRef.current) {
      onSyncRef.current();
    }
  };

  const handleDismissBanner = () => {
    sessionStorage.setItem('dismiss_temp_pass_banner', 'true');
    setBannerOpen(false);
  };

  return (
    <div className="flex h-screen bg-gray-50 relative overflow-hidden">
      <Sidebar 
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
        <Header 
          title={title} 
          onSync={hasSync ? handleSyncClick : undefined} 
          syncing={syncing} 
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          sidebarCollapsed={isSidebarCollapsed}
          extra={headerExtra}
        />
        {bannerOpen && (
          <div className="bg-amber-50 border-b border-amber-200 px-5 py-3 flex items-center justify-between text-amber-800 text-sm">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
              <span>
                <strong>Temporary Password:</strong> You are currently using your temporary password. For your account security, please change your password as soon as possible.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Button 
                size="sm" 
                variant="outline" 
                className="h-8 border-amber-300 text-amber-900 bg-white hover:bg-amber-100 font-bold px-3 rounded-lg" 
                onClick={() => setChangePasswordOpen(true)}
              >
                Change Password
              </Button>
              <button onClick={handleDismissBanner} className="text-amber-500 hover:text-amber-700 transition-colors p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
      <ChangePasswordModal open={changePasswordOpen} onOpenChange={setChangePasswordOpen} />
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated } = usePermission();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          <p className="text-sm text-gray-500 font-medium">Loading layout...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardHeaderProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </DashboardHeaderProvider>
  );
}
