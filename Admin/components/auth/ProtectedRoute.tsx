"use client";

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePermission } from '@/hooks/usePermission';
import { Loader2 } from 'lucide-react';
import PermissionDenied from './PermissionDenied';
import { useAuth } from '@/lib/auth-context';

interface ProtectedRouteProps {
  permission?: string;
  permissions?: string[];
  requireAll?: boolean;
  children: React.ReactNode;
}

export default function ProtectedRoute({
  permission,
  permissions,
  requireAll = false,
  children,
}: ProtectedRouteProps) {
  const router = useRouter();
  const { isAuthenticated, userType, hasPermission, hasAllPermissions, hasAnyPermission } = usePermission();
  const { isLoading } = useAuth();

  useEffect(() => {
    // If not authenticated and not loading, redirect to login
    if (!isAuthenticated && !isLoading) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  if (!isAuthenticated || isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-[#813BF4]" />
          <p className="text-sm text-gray-500 font-medium">Checking authorization...</p>
        </div>
      </div>
    );
  }

  // Admin bypass
  if (userType === 'ADMIN') {
    return <>{children}</>;
  }

  // Check single permission restriction
  if (permission && !hasPermission(permission)) {
    return <PermissionDenied />;
  }

  // Check multiple permission restrictions
  if (permissions && permissions.length > 0) {
    const isAllowed = requireAll
      ? hasAllPermissions(permissions)
      : hasAnyPermission(permissions);

    if (!isAllowed) {
      return <PermissionDenied />;
    }
  }

  return <>{children}</>;
}
