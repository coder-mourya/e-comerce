import { baseApi } from '../../api/baseApi';
import { ApiResponse } from '@/types/auth';

export interface PermissionItem {
  id: string;
  module: string;
  action: string;
  code: string;
}

export interface RoleLevel {
  id: string;
  name: string;
  levelCode: string;
  sortOrder: number;
  qcParameterIds?: string[];
}

export interface RoleDetail {
  id: string;
  name: string;
  description: string | null;
  isSystemRole: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
  permissionsCount?: number;
  usersCount?: number;
  permissions?: string[];
  levels?: RoleLevel[];
}

export const rolesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getRoles: builder.query<ApiResponse<RoleDetail[]>, void>({
      query: () => '/roles',
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map(({ id }) => ({ type: 'Role' as const, id })),
            { type: 'Role', id: 'LIST' },
          ]
          : [{ type: 'Role', id: 'LIST' }],
    }),
    getRoleById: builder.query<ApiResponse<RoleDetail>, string>({
      query: (id) => `/roles/${id}`,
      providesTags: (result, error, id) => [{ type: 'Role', id }],
    }),
    createRole: builder.mutation<ApiResponse<RoleDetail>, { name: string; description?: string; status?: 'ACTIVE' | 'INACTIVE' }>({
      query: (body) => ({
        url: '/roles',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Role', id: 'LIST' }],
    }),
    updateRole: builder.mutation<ApiResponse<RoleDetail>, { id: string; name?: string; description?: string; status?: 'ACTIVE' | 'INACTIVE' }>({
      query: ({ id, ...body }) => ({
        url: `/roles/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Role', id },
        { type: 'Role', id: 'LIST' },
      ],
    }),
    deleteRole: builder.mutation<ApiResponse<{ deleted: boolean }>, string>({
      query: (id) => ({
        url: `/roles/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Role', id: 'LIST' }],
    }),
    assignRolePermissions: builder.mutation<ApiResponse<{ success: boolean }>, { roleId: string; permissionIds: string[] }>({
      query: ({ roleId, permissionIds }) => ({
        url: `/roles/${roleId}/permissions`,
        method: 'POST',
        body: { permissionIds },
      }),
      invalidatesTags: (result, error, { roleId }) => [
        { type: 'Role', id: roleId },
        { type: 'Role', id: 'LIST' },
      ],
    }),
    getPermissions: builder.query<ApiResponse<PermissionItem[]>, void>({
      query: () => '/permissions',
      providesTags: [{ type: 'Permission', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetRolesQuery,
  useGetRoleByIdQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useAssignRolePermissionsMutation,
  useGetPermissionsQuery,
} = rolesApi;
