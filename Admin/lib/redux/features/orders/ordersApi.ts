import { baseApi } from '../../api/baseApi';
import { ApiResponse } from '@/types/auth';

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getOrders: builder.query<ApiResponse<any[]>, { status?: string }>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params.status) queryParams.append('status', params.status);
        return `/orders?${queryParams.toString()}`;
      },
      providesTags: ['Order'],
    }),
    getOrderById: builder.query<ApiResponse<any>, string>({
      query: (id) => `/orders/${id}`,
      providesTags: (result, error, id) => [{ type: 'Order', id }],
    }),
    createOrder: builder.mutation<ApiResponse<any>, any>({
      query: (data) => ({
        url: '/orders',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Order'],
    }),
    updateOrderStatus: builder.mutation<ApiResponse<any>, { id: string; status: string; remarks?: string }>({
      query: ({ id, status, remarks }) => ({
        url: `/orders/${id}/status`,
        method: 'PATCH',
        body: { status, remarks },
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Order', id }, 'Order'],
    }),
  }),
});

export const {
  useGetOrdersQuery,
  useGetOrderByIdQuery,
  useCreateOrderMutation,
  useUpdateOrderStatusMutation,
} = ordersApi;
