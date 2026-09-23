import { baseApi } from '../../api/baseApi';
import { ApiResponse, LoginResponseData, UserItem } from '@/types/auth';

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<ApiResponse<LoginResponseData>, { email: string; password: string }>({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['Auth'],
    }),
    getMe: builder.query<ApiResponse<UserItem>, void>({
      query: () => '/auth/me',
      providesTags: ['Auth'],
    }),
    logoutApi: builder.mutation<ApiResponse<{ success: boolean }>, { refreshToken: string }>({
      query: (body) => ({
        url: '/auth/logout',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Auth'],
    }),
    changePassword: builder.mutation<ApiResponse<{ success: boolean; message: string }>, any>({
      query: (body) => ({
        url: '/auth/change-password',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Auth'],
    }),
  }),
});

export const { useLoginMutation, useGetMeQuery, useLogoutApiMutation, useChangePasswordMutation } = authApi;
