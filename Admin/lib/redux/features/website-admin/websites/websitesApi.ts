import { baseApi } from '../../../api/baseApi';

export interface Website {
  id: string;
  name: string;
  code: string;
  domain?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  logoUrl?: string | null;
  supportEmail?: string | null;
  supportPhone?: string | null;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export const websitesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWebsites: builder.query<Website[], void>({
      query: () => '/website-admin/websites',
      transformResponse: (res: any) => res.data || res,
      providesTags: ['Permission'],
    }),

    getWebsiteById: builder.query<Website, string>({
      query: (id) => `/website-admin/websites/${id}`,
      transformResponse: (res: any) => res.data || res,
      providesTags: (result, error, id) => [{ type: 'Permission', id }],
    }),
  }),
});

export const { useGetWebsitesQuery, useGetWebsiteByIdQuery } = websitesApi;
