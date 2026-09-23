export interface PermissionItem {
  id: string;
  module: string;
  action: string;
  code: string;
  createdAt?: string;
}

export interface RoleItem {
  id: string;
  name: string;
  description?: string | null;
  isSystemRole: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  permissions?: {
    permission: PermissionItem;
  }[];
}

export interface UserItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  userType: 'ADMIN' | 'EMPLOYEE' | 'DISTRIBUTOR' | 'WEBSITE_SUBADMIN';
  roleId?: string | null;
  role?: RoleItem | string | null;
  permissions?: {
    permission: PermissionItem;
    overrideType: 'GRANT' | 'DENY';
  }[];
  hasChangedTemporaryPassword?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResponseData {
  user: UserItem;
  accessToken: string;
  refreshToken: string;
  permissions: string[];
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  message?: string;
  meta?: {
    timestamp: string;
    version: string;
  };
}
