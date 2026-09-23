import { baseApi } from '../../../api/baseApi';

export interface WebsiteCategory {
  id: string;
  websiteId: string;
  parentId?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder: number;
  isVisible: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  createdAt: string;
  updatedAt: string;
  children?: WebsiteCategory[];
}

export interface CreateWebsiteCategoryInput {
  websiteId: string;
  parentId?: string | null;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  sortOrder?: number;
  isVisible?: boolean;
  seoTitle?: string;
  seoDescription?: string;
}

export interface UpdateWebsiteCategoryInput {
  name?: string;
  parentId?: string | null;
  slug?: string;
  description?: string;
  imageUrl?: string;
  sortOrder?: number;
  isVisible?: boolean;
  seoTitle?: string;
  seoDescription?: string;
}

export const websiteCategoriesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWebsiteCategories: builder.query<WebsiteCategory[], { websiteId?: string } | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.websiteId) searchParams.set('websiteId', params.websiteId);
        return `/website-admin/categories?${searchParams.toString()}`;
      },
      transformResponse: (res: any) => res.data || res,
      providesTags: ['Category'],
    }),

    createWebsiteCategory: builder.mutation<WebsiteCategory, CreateWebsiteCategoryInput>({
      query: (body) => ({
        url: '/website-admin/categories',
        method: 'POST',
        body,
      }),
      transformResponse: (res: any) => res.data || res,
      invalidatesTags: ['Category'],
    }),

    updateWebsiteCategory: builder.mutation<WebsiteCategory, { id: string; data: UpdateWebsiteCategoryInput }>({
      query: ({ id, data }) => ({
        url: `/website-admin/categories/${id}`,
        method: 'PUT',
        body: data,
      }),
      transformResponse: (res: any) => res.data || res,
      invalidatesTags: ['Category'],
    }),

    deleteWebsiteCategory: builder.mutation<{ success: boolean }, string>({
      query: (id) => ({
        url: `/website-admin/categories/${id}`,
        method: 'DELETE',
      }),
      transformResponse: (res: any) => res.data || res,
      invalidatesTags: ['Category'],
    }),
  }),
});

export const {
  useGetWebsiteCategoriesQuery,
  useCreateWebsiteCategoryMutation,
  useUpdateWebsiteCategoryMutation,
  useDeleteWebsiteCategoryMutation,
} = websiteCategoriesApi;
