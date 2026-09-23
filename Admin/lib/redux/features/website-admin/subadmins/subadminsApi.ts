import { baseApi } from '../../../api/baseApi';

export interface WebsiteSubadmin {
  id: string;
  websiteId: string;
  userId: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  permissions: string[];
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export const subadminsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWebsiteSubadmins: builder.query<WebsiteSubadmin[], { websiteId?: string } | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.websiteId) searchParams.set('websiteId', params.websiteId);
        return `/website-admin/subadmins?${searchParams.toString()}`;
      },
      transformResponse: (res: any) => res.data || res,
      providesTags: ['User'],
    }),

    assignWebsiteSubadmin: builder.mutation<WebsiteSubadmin, { websiteId: string; userId: string; permissions?: string[] }>({
      query: (body) => ({
        url: '/website-admin/subadmins',
        method: 'POST',
        body,
      }),
      transformResponse: (res: any) => res.data || res,
      invalidatesTags: ['User'],
    }),

    updateWebsiteSubadminStatus: builder.mutation<WebsiteSubadmin, { id: string; status: string; permissions?: string[] }>({
      query: ({ id, ...body }) => ({
        url: `/website-admin/subadmins/${id}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (res: any) => res.data || res,
      invalidatesTags: ['User'],
    }),
  }),
});

export const {
  useGetWebsiteSubadminsQuery,
  useAssignWebsiteSubadminMutation,
  useUpdateWebsiteSubadminStatusMutation,
} = subadminsApi;
