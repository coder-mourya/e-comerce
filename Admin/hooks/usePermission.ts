import { useAppSelector } from '@/lib/redux/store';
import { log } from 'console';

export function usePermission() {
  const { permissions, role, userType, isAuthenticated, user } = useAppSelector((state) => state.auth);

  /**
   * Check if user has a specific permission code (e.g. 'users.manage', 'orders.manage').
   * ADMIN account type bypasses permission checks.
   */
  const hasPermission = (requiredPermission: string): boolean => {
    if (!isAuthenticated) return false;
    if (userType === 'ADMIN') return true;

    // Check exact permission match
    if (permissions.includes(requiredPermission)) return true;

    // Check wildcard full_access permission match (e.g. distributors.full_access)
    const parts = requiredPermission.split('.');
    if (parts.length > 0) {
      const moduleName = parts[0];
      if (permissions.includes(`${moduleName}.full_access`)) return true;
    }

    return false;
  };

  /**
   * Check if user has ALL of the required permission codes.
   */
  const hasAllPermissions = (requiredPermissions: string[]): boolean => {
    if (!isAuthenticated) return false;
    if (userType === 'ADMIN') return true;
    return requiredPermissions.every((perm) => hasPermission(perm));
  };

  /**
   * Check if user has ANY of the required permission codes.
   */
  const hasAnyPermission = (requiredPermissions: string[]): boolean => {
    if (!isAuthenticated) return false;
    if (userType === 'ADMIN') return true;
    return requiredPermissions.some((perm) => hasPermission(perm));
  };

  /**
   * Check if user matches required account type.
   */
  const hasAccountType = (requiredType: 'ADMIN' | 'EMPLOYEE' | 'DISTRIBUTOR'): boolean => {
    if (!isAuthenticated) return false;
    return userType === requiredType;
  };

  return {
    permissions,
    role,
    userType,
    user,
    isAuthenticated,
    hasPermission,
    hasAllPermissions,
    hasAnyPermission,
    hasAccountType,
  };
}
