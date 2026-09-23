import { baseApi } from '../../../api/baseApi';

export interface WebsiteOrderItem {
  id: string;
  orderId: string;
  productId?: string | null;
  variantId?: string | null;
  productName: string;
  variantTitle?: string | null;
  sku?: string | null;
  price: number;
  quantity: number;
  totalAmount: number;
  snapshotData: any;
  product?: {
    id: string;
    title: string;
    slug: string;
    sku?: string | null;
    images?: Array<{ url: string }>;
  } | null;
}

export interface WebsiteOrderAddress {
  id: string;
  orderId: string;
  addressType: 'SHIPPING' | 'BILLING';
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface WebsiteOrderStatusHistory {
  id: string;
  orderId: string;
  fromStatus?: string | null;
  toStatus: string;
  changedByRole: string;
  remarks?: string | null;
  createdAt: string;
}

export interface WebsitePayment {
  id: string;
  paymentMethod: string;
  amount: number;
  status: string;
  gatewayName?: string | null;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  transactions?: Array<{
    id: string;
    transactionType: string;
    amount: number;
    status: string;
    createdAt: string;
  }>;
}

export interface WebsiteOrderCustomer {
  id: string;
  firstName: string;
  lastName?: string | null;
  email: string;
  phone: string;
  status: string;
  createdAt: string;
}

export interface WebsiteOrder {
  id: string;
  websiteId: string;
  orderNumber: string;
  customerId?: string | null;
  customerEmail: string;
  customerPhone: string;
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';
  fulfillmentStatus: 'UNFULFILLED' | 'PARTIALLY_FULFILLED' | 'FULFILLED' | 'RETURNED';
  subtotalAmount: number;
  taxAmount: number;
  shippingAmount: number;
  discountAmount: number;
  totalAmount: number;
  currency: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: WebsiteOrderCustomer | null;
  items: WebsiteOrderItem[];
  addresses: WebsiteOrderAddress[];
  statusHistory?: WebsiteOrderStatusHistory[];
  payments?: WebsitePayment[];
}

export interface OrdersQueryResponse {
  orders: WebsiteOrder[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminOrders: builder.query<
      OrdersQueryResponse,
      { websiteId?: string; status?: string; paymentStatus?: string; search?: string; page?: number; limit?: number }
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params.websiteId) searchParams.set('websiteId', params.websiteId);
        if (params.status) searchParams.set('status', params.status);
        if (params.paymentStatus) searchParams.set('paymentStatus', params.paymentStatus);
        if (params.search) searchParams.set('search', params.search);
        if (params.page) searchParams.set('page', String(params.page));
        if (params.limit) searchParams.set('limit', String(params.limit));

        return {
          url: `/website-admin/orders?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      transformResponse: (response: any) => response.data || response,
      providesTags: ['Order'],
    }),

    getAdminOrderById: builder.query<WebsiteOrder, string>({
      query: (id) => ({
        url: `/website-admin/orders/${id}`,
        method: 'GET',
      }),
      transformResponse: (response: any) => response.data || response,
      providesTags: (result, error, id) => [{ type: 'Order', id }],
    }),

    updateOrderStatus: builder.mutation<
      WebsiteOrder,
      { id: string; status?: string; paymentStatus?: string; fulfillmentStatus?: string; remarks?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/website-admin/orders/${id}/status`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: any) => response.data || response,
      invalidatesTags: (result, error, { id }) => ['Order', { type: 'Order', id }],
    }),
  }),
});

export const {
  useGetAdminOrdersQuery,
  useGetAdminOrderByIdQuery,
  useUpdateOrderStatusMutation,
} = ordersApi;
