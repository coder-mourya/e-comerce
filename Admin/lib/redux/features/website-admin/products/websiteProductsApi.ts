import { baseApi } from '../../../api/baseApi';

export interface WebsiteProduct {
  id: string;
  websiteId: string;
  categoryId?: string | null;
  title: string;
  slug: string;
  description?: string | null;
  specifications?: any;
  brand?: string | null;
  tags?: any;
  basePrice: number;
  compareAtPrice?: number | null;
  sku?: string | null;
  barcode?: string | null;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  isVisible: boolean;
  isFeatured: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  category?: { id: string; name: string; slug: string } | null;
  images?: Array<{ id: string; url: string; imageKey?: string | null; isPrimary: boolean }>;
  options?: Array<{ id: string; name: string; values: Array<{ id: string; value: string }> }>;
  variants?: Array<{ id: string; sku: string; price: number; compareAtPrice?: number | null; optionValues: any }>;
}

export interface CreateWebsiteProductInput {
  websiteId: string;
  categoryId?: string | null;
  title: string;
  slug?: string;
  description?: string;
  specifications?: any;
  brand?: string;
  tags?: string[];
  basePrice: number;
  compareAtPrice?: number;
  sku?: string;
  barcode?: string;
  status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  isVisible?: boolean;
  isFeatured?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  images?: Array<{ url: string; imageKey?: string; isPrimary?: boolean; sortOrder?: number }>;
  options?: Array<{ name: string; position?: number; values: Array<{ value: string; position?: number }> }>;
  variants?: Array<{ sku: string; price: number; compareAtPrice?: number; optionValues: Record<string, string> }>;
}

export interface UpdateWebsiteProductInput {
  categoryId?: string | null;
  title?: string;
  slug?: string;
  description?: string;
  specifications?: any;
  brand?: string;
  tags?: string[];
  basePrice?: number;
  compareAtPrice?: number;
  sku?: string;
  barcode?: string;
  status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  isVisible?: boolean;
  isFeatured?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  images?: Array<{ url: string; imageKey?: string; isPrimary?: boolean; sortOrder?: number }>;
  options?: Array<{ name: string; position?: number; values: Array<{ value: string; position?: number }> }>;
  variants?: Array<{ id?: string; sku: string; price: number; compareAtPrice?: number; optionValues: Record<string, string> }>;
}

export const websiteProductsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWebsiteProducts: builder.query<
      { items: WebsiteProduct[]; meta: { total: number; page: number; limit: number; totalPages: number } },
      { websiteId?: string; search?: string; categoryId?: string; status?: string; isVisible?: boolean; page?: number; limit?: number }
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params.websiteId) searchParams.set('websiteId', params.websiteId);
        if (params.search) searchParams.set('search', params.search);
        if (params.categoryId) searchParams.set('categoryId', params.categoryId);
        if (params.status) searchParams.set('status', params.status);
        if (params.isVisible !== undefined) searchParams.set('isVisible', String(params.isVisible));
        if (params.page) searchParams.set('page', String(params.page));
        if (params.limit) searchParams.set('limit', String(params.limit));

        return {
          url: `/website-admin/products?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      transformResponse: (response: any) => response.data || response,
      providesTags: ['Product'],
    }),

    getWebsiteProductById: builder.query<WebsiteProduct, string>({
      query: (id) => `/website-admin/products/${id}`,
      transformResponse: (response: any) => response.data || response,
      providesTags: (result, error, id) => [{ type: 'Product', id }],
    }),

    createWebsiteProduct: builder.mutation<WebsiteProduct, CreateWebsiteProductInput>({
      query: (body) => ({
        url: '/website-admin/products',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => response.data || response,
      invalidatesTags: ['Product', 'Inventory'],
    }),

    updateWebsiteProduct: builder.mutation<WebsiteProduct, { id: string; data: UpdateWebsiteProductInput }>({
      query: ({ id, data }) => ({
        url: `/website-admin/products/${id}`,
        method: 'PUT',
        body: data,
      }),
      transformResponse: (response: any) => response.data || response,
      invalidatesTags: (result, error, { id }) => ['Product', { type: 'Product', id }, 'Inventory'],
    }),

    deleteWebsiteProduct: builder.mutation<{ success: boolean }, string>({
      query: (id) => ({
        url: `/website-admin/products/${id}`,
        method: 'DELETE',
      }),
      transformResponse: (response: any) => response.data || response,
      invalidatesTags: ['Product', 'Inventory'],
    }),
  }),
});

export const {
  useGetWebsiteProductsQuery,
  useGetWebsiteProductByIdQuery,
  useCreateWebsiteProductMutation,
  useUpdateWebsiteProductMutation,
  useDeleteWebsiteProductMutation,
} = websiteProductsApi;
