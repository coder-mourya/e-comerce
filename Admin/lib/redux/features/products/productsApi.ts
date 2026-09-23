import { baseApi } from '../../api/baseApi';
import { ApiResponse } from '@/types/auth';

export const productsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<
      ApiResponse<{ products: any[]; pagination: any }>,
      { page: number; limit: number; search?: string; status?: string; categoryId?: string; variationId?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' }
    >({
      query: (params) => ({
        url: '/products',
        method: 'GET',
        params,
      }),
      providesTags: ['Product'],
    }),
    getMainProducts: builder.query<
      ApiResponse<{ products: any[]; pagination: any }>,
      { page: number; limit: number; search?: string; status?: string; variationId?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' }
    >({
      query: (params) => ({
        url: '/products/main',
        method: 'GET',
        params,
      }),
      providesTags: ['Product'],
    }),
    getAccessories: builder.query<
      ApiResponse<{ products: any[] }>,
      void
    >({
      query: () => ({
        url: '/products/accessories',
        method: 'GET',
      }),
      providesTags: ['Product'],
    }),
    getProductById: builder.query<ApiResponse<any>, string>({
      query: (id) => `/products/${id}`,
      providesTags: (result, error, id) => [{ type: 'Product', id }],
    }),
    getCategories: builder.query<ApiResponse<any[]>, void>({
      query: () => '/user-categories/categories',
      providesTags: ['Product'],
    }),
    getUserCategorySelections: builder.query<ApiResponse<any>, void>({
      query: () => '/user-categories/selections',
      providesTags: ['Product'],
    }),
    saveUserCategorySelections: builder.mutation<ApiResponse<any>, { selections: string[] }>({
      query: (body) => ({
        url: '/user-categories/selections',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Product'],
    }),

    // Category CRUD Management Endpoints
    getManageCategories: builder.query<
      ApiResponse<{ categories: any[]; pagination: any }>,
      { page: number; limit: number; search?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' }
    >({
      query: (params) => ({
        url: '/categories',
        method: 'GET',
        params,
      }),
      providesTags: ['Category'],
    }),
    createCategory: builder.mutation<ApiResponse<any>, { name: string }>({
      query: (body) => ({
        url: '/categories',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Category'],
    }),
    updateCategory: builder.mutation<ApiResponse<any>, { id: string; name: string }>({
      query: ({ id, ...body }) => ({
        url: `/categories/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Category'],
    }),
    deleteCategory: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/categories/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Category'],
    }),

    // Variation CRUD Management Endpoints
    getManageVariations: builder.query<
      ApiResponse<{ variations: any[]; pagination: any }>,
      { page: number; limit: number; search?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' }
    >({
      query: (params) => ({
        url: '/variations',
        method: 'GET',
        params,
      }),
      providesTags: ['Variation'],
    }),
    createVariation: builder.mutation<ApiResponse<any>, { name: string }>({
      query: (body) => ({
        url: '/variations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Variation'],
    }),
    updateVariation: builder.mutation<ApiResponse<any>, { id: string; name: string }>({
      query: ({ id, ...body }) => ({
        url: `/variations/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Variation'],
    }),
    deleteVariation: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/variations/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Variation'],
    }),

    // Product CRUD Endpoints
    createProduct: builder.mutation<ApiResponse<any>, { skuCode: string; name: string; categoryId?: string | null; variationId?: string | null; qty: number; amount?: number | null; status: string }>({
      query: (body) => ({
        url: '/products',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Product'],
    }),
    updateProduct: builder.mutation<ApiResponse<any>, { id: string; skuCode: string; name: string; categoryId?: string | null; variationId?: string | null; qty: number; amount?: number | null; status: string }>({
      query: ({ id, ...body }) => ({
        url: `/products/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Product'],
    }),
    deleteProduct: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/products/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Product'],
    }),
    toggleProductStatus: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/products/${id}/toggle-status`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Product'],
    }),

    // Dynamic Form Sections Endpoints
    getFormSections: builder.query<
      ApiResponse<{ sections: any[]; pagination: any }>,
      { page: number; limit: number; search?: string; status?: string; productId?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' }
    >({
      query: (params) => ({
        url: '/sections',
        method: 'GET',
        params,
      }),
      providesTags: ['Section'],
    }),
    createFormSection: builder.mutation<ApiResponse<any>, { productId: string; name: string; sortOrder?: number; status?: string }>({
      query: (body) => ({
        url: '/sections',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Section'],
    }),
    updateFormSection: builder.mutation<ApiResponse<any>, { id: string; name: string; sortOrder: number; status: string }>({
      query: ({ id, ...body }) => ({
        url: `/sections/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Section'],
    }),
    deleteFormSection: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/sections/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Section'],
    }),
    toggleSectionStatus: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/sections/${id}/toggle-status`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Section'],
    }),

    // Dynamic Form Groups Endpoints
    createFormGroup: builder.mutation<ApiResponse<any>, { sectionId: string; name: string; sortOrder?: number; status?: string }>({
      query: (body) => ({
        url: '/groups',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Section', 'Field'],
    }),
    updateFormGroup: builder.mutation<ApiResponse<any>, { id: string; name: string; sortOrder: number; status: string }>({
      query: ({ id, ...body }) => ({
        url: `/groups/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Section', 'Field'],
    }),
    deleteFormGroup: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/groups/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Section', 'Field'],
    }),
    toggleGroupStatus: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/groups/${id}/toggle-status`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Section', 'Field'],
    }),

    // Dynamic Form Fields Endpoints
    getFormFields: builder.query<
      ApiResponse<{ fields: any[]; pagination: any }>,
      { page: number; limit: number; search?: string; status?: string; sectionId?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' }
    >({
      query: (params) => ({
        url: '/fields',
        method: 'GET',
        params,
      }),
      providesTags: ['Field'],
    }),
    createFormField: builder.mutation<ApiResponse<any>, { sectionId: string; label: string; fieldType: string; options?: string[] | null; isRequired?: boolean; isActive?: boolean; sortOrder?: number }>({
      query: (body) => ({
        url: '/fields',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Field', 'Section'],
    }),
    updateFormField: builder.mutation<ApiResponse<any>, { id: string; label: string; fieldType: string; options?: string[] | null; isRequired: boolean; isActive: boolean; sortOrder: number }>({
      query: ({ id, ...body }) => ({
        url: `/fields/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Field', 'Section'],
    }),
    deleteFormField: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/fields/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Field', 'Section'],
    }),
    toggleFieldStatus: builder.mutation<ApiResponse<any>, string>({
      query: (id) => ({
        url: `/fields/${id}/toggle-status`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Field', 'Section'],
    }),

    // Product Dynamic Form configurations
    getProductDynamicForm: builder.query<ApiResponse<{ product: any; sections: any[] }>, string>({
      query: (id) => `/products/${id}/dynamic-form?includeInactive=true`,
      providesTags: ['Product', 'Section', 'Field'],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetMainProductsQuery,
  useGetProductByIdQuery,
  useGetCategoriesQuery,
  useGetUserCategorySelectionsQuery,
  useSaveUserCategorySelectionsMutation,
  useGetManageCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useGetManageVariationsQuery,
  useCreateVariationMutation,
  useUpdateVariationMutation,
  useDeleteVariationMutation,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useToggleProductStatusMutation,
  useGetFormSectionsQuery,
  useCreateFormSectionMutation,
  useUpdateFormSectionMutation,
  useDeleteFormSectionMutation,
  useToggleSectionStatusMutation,
  useCreateFormGroupMutation,
  useUpdateFormGroupMutation,
  useDeleteFormGroupMutation,
  useToggleGroupStatusMutation,
  useGetFormFieldsQuery,
  useCreateFormFieldMutation,
  useUpdateFormFieldMutation,
  useDeleteFormFieldMutation,
  useToggleFieldStatusMutation,
  useGetProductDynamicFormQuery,
  useLazyGetProductDynamicFormQuery,
  useGetAccessoriesQuery,
} = productsApi;
