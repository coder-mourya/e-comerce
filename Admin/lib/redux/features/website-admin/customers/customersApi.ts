import { baseApi } from '../../../api/baseApi';

export interface CustomerAddress {
  id: string;
  websiteId: string;
  customerId: string;
  addressType: 'SHIPPING' | 'BILLING' | 'BOTH';
  isDefault: boolean;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteCustomerItem {
  id: string;
  websiteId: string;
  firstName: string;
  lastName?: string | null;
  email: string;
  phone?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  createdAt: string;
  updatedAt?: string;
  website?: { id: string; name: string; code: string };
  addresses?: CustomerAddress[];
  orders?: Array<{
    id: string;
    orderNumber: string;
    totalAmount: number;
    status: string;
    createdAt: string;
  }>;
  _count?: {
    orders: number;
    addresses: number;
  };
}

export interface UpdateCustomerStatusPayload {
  customerId: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
}

export const customersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWebsiteCustomers: builder.query<
      { items: WebsiteCustomerItem[]; meta: { total: number; page: number; limit: number; totalPages: number } },
      { websiteId?: string; search?: string; status?: string; page?: number; limit?: number }
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params.websiteId) searchParams.set('websiteId', params.websiteId);
        if (params.search) searchParams.set('search', params.search);
        if (params.status) searchParams.set('status', params.status);
        if (params.page) searchParams.set('page', String(params.page));
        if (params.limit) searchParams.set('limit', String(params.limit));

        return {
          url: `/website-admin/customers?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      transformResponse: (response: any) => response.data || response,
      providesTags: ['Customer'],
    }),

    getWebsiteCustomerById: builder.query<WebsiteCustomerItem, string>({
      query: (id) => `/website-admin/customers/${id}`,
      transformResponse: (response: any) => response.data || response,
      providesTags: (result, error, id) => [{ type: 'Customer', id }],
    }),

    updateWebsiteCustomerStatus: builder.mutation<WebsiteCustomerItem, UpdateCustomerStatusPayload>({
      query: ({ customerId, status }) => ({
        url: `/website-admin/customers/${customerId}/status`,
        method: 'PATCH',
        body: { status },
      }),
      transformResponse: (response: any) => response.data || response,
      invalidatesTags: (result, error, { customerId }) => ['Customer', { type: 'Customer', id: customerId }],
    }),
  }),
});

export const {
  useGetWebsiteCustomersQuery,
  useGetWebsiteCustomerByIdQuery,
  useUpdateWebsiteCustomerStatusMutation,
} = customersApi;
