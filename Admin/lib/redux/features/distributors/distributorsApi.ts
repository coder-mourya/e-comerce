import { baseApi } from '../../api/baseApi';

export const distributorsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDistributors: builder.query<any, { page: number; limit: number; search?: string; status?: string; state?: string; district?: string; fromDate?: string; toDate?: string }>({
      query: (params) => ({
        url: '/distributors',
        method: 'GET',
        params,
      }),
      providesTags: ['User'],
    }),
    getDistributorById: builder.query<any, string>({
      query: (id) => `/distributors/${id}`,
      providesTags: (result, error, id) => [{ type: 'User', id }],
    }),
    createDistributor: builder.mutation<any, any>({
      query: (body) => ({
        url: '/distributors',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['User'],
    }),
    updateDistributor: builder.mutation<any, { id: string; data: any }>({
      query: ({ id, data }) => ({
        url: `/distributors/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => ['User', { type: 'User', id }],
    }),
    toggleDistributorActive: builder.mutation<any, string>({
      query: (id) => ({
        url: `/distributors/${id}/toggle-active`,
        method: 'PATCH',
      }),
      invalidatesTags: (result, error, id) => ['User', { type: 'User', id }],
    }),
    deleteDistributor: builder.mutation<any, string>({
      query: (id) => ({
        url: `/distributors/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['User'],
    }),
  }),
});

export const {
  useGetDistributorsQuery,
  useGetDistributorByIdQuery,
  useCreateDistributorMutation,
  useUpdateDistributorMutation,
  useToggleDistributorActiveMutation,
  useDeleteDistributorMutation,
} = distributorsApi;
