import { baseApi } from '../../api/baseApi';
import { ApiResponse } from '@/types/auth';

export interface UserDetail {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone: string | null;
  role: string | null;
  roleId: string | null;
  userType: 'ADMIN' | 'EMPLOYEE' | 'DISTRIBUTOR';
  employeeId: string | null;
  isActive: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  levelIds?: string[];
  levelCount?: number;
  isDistributor?: boolean;
  levels?: Array<{ id: string; name: string; levelCode: string }>;
}

interface UsersResponse {
  users: UserDetail[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<ApiResponse<UsersResponse>, { page: number; limit: number; search?: string; status?: string }>({
      query: ({ page, limit, search, status }) => {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString(),
        });
        if (search) params.append('search', search);
        if (status && status !== 'all') params.append('status', status);
        return `/users?${params.toString()}`;
      },
      providesTags: (result) =>
        result?.data?.users
          ? [
            ...result.data.users.map(({ id }) => ({ type: 'User' as const, id })),
            { type: 'User', id: 'LIST' },
          ]
          : [{ type: 'User', id: 'LIST' }],
    }),
    getUserById: builder.query<ApiResponse<any>, string>({
      query: (id) => `/users/${id}`,
      providesTags: (result, error, id) => [{ type: 'User', id }],
    }),
    toggleUserActive: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/users/${id}/toggle-active`,
        method: 'PATCH',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
      ],
    }),
    updateUser: builder.mutation<ApiResponse<any>, { id: string; data: any }>({
      query: ({ id, data }) => ({
        url: `/users/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
      ],
    }),
    createUser: builder.mutation<ApiResponse<any>, any>({
      query: (body) => ({
        url: '/users',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'User', id: 'LIST' }],
    }),
    deleteUser: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/users/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
      ],
    }),
    updateProjectCount: builder.mutation<ApiResponse<any>, { subCategoryId: string; projectCount: number; userId: string }>({
      query: ({ subCategoryId, projectCount, userId }) => ({
        url: `/users/category/${subCategoryId}/project-count`,
        method: 'PATCH',
        body: { projectCount, userId },
      }),
      invalidatesTags: (result, error, { userId }) => [
        { type: 'User', id: userId },
      ],
    }),
    makeDistributor: builder.mutation<ApiResponse<any>, { id: string; states: string[]; districts: string[] }>({
      query: ({ id, states, districts }) => ({
        url: `/users/${id}/make-distributor`,
        method: 'POST',
        body: { states, districts },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetUserByIdQuery,
  useToggleUserActiveMutation,
  useUpdateUserMutation,
  useCreateUserMutation,
  useDeleteUserMutation,
  useUpdateProjectCountMutation,
  useMakeDistributorMutation,
} = usersApi;
