import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { UserItem } from '@/types/auth';

interface AuthState {
  user: UserItem | null;
  role: string | null;
  userType: 'ADMIN' | 'EMPLOYEE' | 'DISTRIBUTOR' | 'WEBSITE_SUBADMIN' | null;
  accessToken: string | null;
  refreshToken: string | null;
  permissions: string[];
  isAuthenticated: boolean;
}

const initialState: AuthState = {
  user: null,
  role: null,
  userType: null,
  accessToken: null,
  refreshToken: null,
  permissions: [],
  isAuthenticated: false,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        user: any;
        accessToken: string;
        refreshToken: string;
        permissions?: string[];
      }>
    ) => {
      const { user, accessToken, refreshToken, permissions } = action.payload;
      state.user = user;
      state.role = typeof user.role === 'string' ? user.role : (user.role?.name || null);
      state.userType = user.userType || null;
      state.accessToken = accessToken;
      state.refreshToken = refreshToken;
      state.permissions = permissions || [];
      state.isAuthenticated = true;
    },
    updateUser: (state, action: PayloadAction<any>) => {
      state.user = action.payload;
      state.role = typeof action.payload.role === 'string' ? action.payload.role : (action.payload.role?.name || null);
      state.userType = action.payload.userType || null;
    },
    updatePermissions: (state, action: PayloadAction<string[]>) => {
      state.permissions = action.payload;
    },
    logout: (state) => {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('dismiss_temp_pass_banner');
      }
      state.user = null;
      state.role = null;
      state.userType = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.permissions = [];
      state.isAuthenticated = false;
    },
  },
});

export const { setCredentials, updateUser, updatePermissions, logout } = authSlice.actions;
export default authSlice.reducer;
