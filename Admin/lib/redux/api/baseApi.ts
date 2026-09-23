import {
  createApi,
  fetchBaseQuery,
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { RootState } from '../store';
import { setCredentials, logout } from '../features/auth/authSlice';
import { ApiResponse } from '@/types/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const refreshToken = (api.getState() as RootState).auth.refreshToken;
    if (refreshToken) {
      // Attempt token refresh
      const refreshResult = await rawBaseQuery(
        {
          url: '/auth/refresh',
          method: 'POST',
          body: { refreshToken },
        },
        api,
        extraOptions
      );

      if (refreshResult.data) {
        const responseData = (refreshResult.data as ApiResponse<{ accessToken: string; refreshToken: string }>).data;
        if (responseData?.accessToken) {
          const currentUser = (api.getState() as RootState).auth.user;
          const currentPermissions = (api.getState() as RootState).auth.permissions;

          if (currentUser) {
            api.dispatch(
              setCredentials({
                user: currentUser,
                accessToken: responseData.accessToken,
                refreshToken: responseData.refreshToken || refreshToken,
                permissions: currentPermissions,
              })
            );

            // Retry original query
            result = await rawBaseQuery(args, api, extraOptions);
          } else {
            api.dispatch(logout());
          }
        } else {
          api.dispatch(logout());
        }
      } else {
        api.dispatch(logout());
      }
    } else {
      api.dispatch(logout());
    }
  }

  if (result.error) {
    const errorData = result.error.data as any;
    const errorCode = errorData?.error?.code;
    if (errorCode === 'ACCOUNT_DEACTIVATED' || errorCode === 'DISTRIBUTOR_ACCOUNT_DEACTIVATED') {
      api.dispatch(logout());
      if (typeof window !== 'undefined') {
        window.location.href = `/login?inactive=true&type=${errorCode === 'DISTRIBUTOR_ACCOUNT_DEACTIVATED' ? 'distributor' : 'employee'}`;
      }
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'baseApi',
  baseQuery: baseQueryWithReauth,
  refetchOnMountOrArgChange: true,
  tagTypes: [
    'Auth',
    'User',
    'Role',
    'Permission',
    'Product',
    'Category',
    'Variation',
    'Section',
    'Field',
    'Order',
    'Technician',
    'QC',
    'Inventory',
    'InventoryLog',
    'Customer',
    'ProductLevel',
    'Payment',
    'WebsitePayment',
    'SupportTicket',
  ],
  endpoints: () => ({}),
});
