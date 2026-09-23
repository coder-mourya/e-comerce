import { baseApi } from '../../api/baseApi';
import { ApiResponse } from '@/types/auth';

export const permissionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPermissions: builder.query<ApiResponse<any[]>, void>({
      query: () => '/permissions',
      providesTags: ['Permission'],
    }),
  }),
});

export const { useGetPermissionsQuery } = permissionsApi;
