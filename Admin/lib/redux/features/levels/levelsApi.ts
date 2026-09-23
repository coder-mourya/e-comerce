import { baseApi } from '../../api/baseApi';
import { ApiResponse } from '@/types/auth';

export interface LevelDetail {
  id: string;
  productId: string;
  productName?: string;
  name: string;
  levelCode: string;
  sortOrder: number;
  status: 'ACTIVE' | 'INACTIVE';
  qcParameterIds?: string[];
  qcParameterTexts?: string[];
  qcParameters?: Array<{ id: string; itemName: string; particulars: string }>;
}

export interface ProductLevelSummary {
  sequence: number;
  id: string;
  skuCode: string;
  name: string;
  totalLevels: number;
  status: string;
  levels: Array<{
    id: string;
    name: string;
    levelCode: string;
    sortOrder: number;
    status: string;
  }>;
}

export interface EmployeeProductLevelGroup {
  product: { id: string; name: string };
  levels: Array<{
    id: string;
    name: string;
    levelCode: string;
    sortOrder: number;
  }>;
}

export const levelsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLevelsSummary: builder.query<ApiResponse<{ products: ProductLevelSummary[]; pagination: any }>, { page: number; limit: number; search?: string; status?: string }>({
      query: (params) => {
        const queryParams = new URLSearchParams({
          page: params.page.toString(),
          limit: params.limit.toString(),
        });
        if (params.search) queryParams.append('search', params.search);
        if (params.status && params.status !== 'all') queryParams.append('status', params.status);

        return `/levels?${queryParams.toString()}`;
      },
      providesTags: (result) =>
        result?.data?.products
          ? [
            ...result.data.products.map(({ id }) => ({ type: 'ProductLevel' as const, id })),
            { type: 'ProductLevel', id: 'LIST' },
          ]
          : [{ type: 'ProductLevel', id: 'LIST' }],
    }),
    getProductLevels: builder.query<ApiResponse<LevelDetail[]>, string>({
      query: (productId) => `/levels/products/${productId}`,
      providesTags: (result, error, productId) => [{ type: 'ProductLevel', id: `PRODUCT_${productId}` }],
    }),
    getLevelById: builder.query<ApiResponse<LevelDetail>, string>({
      query: (id) => `/levels/${id}`,
      providesTags: (result, error, id) => [{ type: 'ProductLevel', id }],
    }),
    createLevel: builder.mutation<ApiResponse<LevelDetail>, { productId: string; name: string; sortOrder: number; status: 'ACTIVE' | 'INACTIVE'; qcParameters?: string[] }>({
      query: (body) => ({
        url: '/levels',
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { productId }) => [
        { type: 'ProductLevel', id: 'LIST' },
        { type: 'ProductLevel', id: `PRODUCT_${productId}` },
        'Order',
      ],
    }),
    updateLevel: builder.mutation<ApiResponse<LevelDetail>, { id: string; productId: string; name?: string; sortOrder?: number; status?: 'ACTIVE' | 'INACTIVE'; qcParameters?: string[] }>({
      query: ({ id, ...body }) => ({
        url: `/levels/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (result, error, { id, productId }) => [
        { type: 'ProductLevel', id },
        { type: 'ProductLevel', id: 'LIST' },
        { type: 'ProductLevel', id: `PRODUCT_${productId}` },
        'Order',
      ],
    }),
    deleteLevel: builder.mutation<ApiResponse<{ success: boolean }>, { id: string; productId: string }>({
      query: ({ id }) => ({
        url: `/levels/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { id, productId }) => [
        { type: 'ProductLevel', id: 'LIST' },
        { type: 'ProductLevel', id: `PRODUCT_${productId}` },
        'Order',
      ],
    }),
    deleteProductLevels: builder.mutation<ApiResponse<{ success: boolean }>, { productId: string }>({
      query: ({ productId }) => ({
        url: `/levels/products/${productId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { productId }) => [
        { type: 'ProductLevel', id: 'LIST' },
        { type: 'ProductLevel', id: `PRODUCT_${productId}` },
        'Order',
      ],
    }),
    getEmployeeAssignedLevels: builder.query<ApiResponse<EmployeeProductLevelGroup[]>, string>({
      query: (employeeId) => `/levels/employee/${employeeId}`,
      providesTags: (result, error, employeeId) => [{ type: 'User', id: `LEVELS_${employeeId}` }],
    }),
    assignEmployeeProductLevels: builder.mutation<ApiResponse<{ success: boolean }>, { employeeId: string; productId: string; levelIds: string[] }>({
      query: ({ employeeId, ...body }) => ({
        url: `/levels/employee/${employeeId}/assign`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { employeeId }) => [
        { type: 'User', id: `LEVELS_${employeeId}` },
        'User',
      ],
    }),
  }),
});

export const {
  useGetLevelsSummaryQuery,
  useGetProductLevelsQuery,
  useGetLevelByIdQuery,
  useCreateLevelMutation,
  useUpdateLevelMutation,
  useDeleteLevelMutation,
  useDeleteProductLevelsMutation,
  useGetEmployeeAssignedLevelsQuery,
  useAssignEmployeeProductLevelsMutation,
} = levelsApi;
