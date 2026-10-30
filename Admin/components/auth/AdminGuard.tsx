"use client";

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePermission } from '@/hooks/usePermission';
import { Loader2, ShieldAlert } from 'lucide-react';
import { Button } from '../ui/button';

interface AdminGuardProps {
  permission?: string;
  permissions?: string[];
  requireAll?: boolean;
  children: React.ReactNode;
}

export function AdminGuard({
  permission,
  permissions,
  requireAll = false,
  children,
}: AdminGuardProps) {
  const router = useRouter();
  const { isAuthenticated, hasPermission, hasAllPermissions, hasAnyPermission } = usePermission();

  useEffect(() => {
    // If we've initialized and the user is not authenticated, redirect to login
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          <p className="text-sm text-gray-500 font-medium">Checking authorization...</p>
        </div>
      </div>
    );
  }

  // Check single permission
  if (permission && !hasPermission(permission)) {
    return <AccessDeniedView />;
  }

  // Check multiple permissions
  if (permissions && permissions.length > 0) {
    const isAllowed = requireAll
      ? hasAllPermissions(permissions)
      : hasAnyPermission(permissions);

    if (!isAllowed) {
      return <AccessDeniedView />;
    }
  }

  return <>{children}</>;
}

function AccessDeniedView() {
  const router = useRouter();

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-gray-50 p-4">
      <div className="flex max-w-md flex-col items-center text-center space-y-4 p-8 bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-50 text-red-600">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-xl font-bold text-gray-900">Access Denied</h3>
          <p className="text-sm text-gray-500">
            You do not have the required permissions to access this section. Please contact your administrator if you believe this is an error.
          </p>
        </div>
        <div className="flex gap-3 w-full">
          <Button variant="outline" className="flex-1" onClick={() => router.back()}>
            Go Back
          </Button>
          <Button className="flex-1" onClick={() => router.push('/website-admin')}>
            Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
