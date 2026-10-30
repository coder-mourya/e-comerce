import { baseApi } from '../../../api/baseApi';

export interface WebsitePaymentTransaction {
  id: string;
  paymentId: string;
  transactionType: 'PAYMENT_INITIATED' | 'PAYMENT_SUCCESS' | 'PAYMENT_FAILED' | 'REFUND_INITIATED' | 'REFUND_SUCCESS' | 'REFUND_FAILED';
  gatewayTransactionId?: string | null;
  amount: number;
  currency: string;
  status: string;
  payload?: any;
  createdAt: string;
}

export interface WebsitePaymentRecord {
  id: string;
  websiteId: string;
  orderId: string;
  paymentMethod: string;
  gatewayName?: string | null;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  gatewaySignature?: string | null;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  order?: {
    id: string;
    orderNumber: string;
    customerEmail: string;
    customerPhone: string;
    totalAmount: number;
    currency: string;
    customer?: {
      id: string;
      firstName: string;
      lastName?: string | null;
      email: string;
    } | null;
  };
  transactions?: WebsitePaymentTransaction[];
}

export interface GetAdminPaymentsParams {
  websiteId: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdminPaymentsResponse {
  payments: WebsitePaymentRecord[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  summary: {
    totalRevenue: number;
    paidCount: number;
    failedCount: number;
    pendingCount: number;
  };
}

export const websiteAdminPaymentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminPayments: builder.query<AdminPaymentsResponse, GetAdminPaymentsParams>({
      query: (params) => ({
        url: '/website-admin/payments',
        params,
      }),
      transformResponse: (res: any) => {
        const payload = res?.data !== undefined ? res.data : res;
        if (payload?.payment) return payload;
        return { payment: payload };
      },
      providesTags: ['WebsitePayment'],
    }),

    getAdminPaymentById: builder.query<{ payment: WebsitePaymentRecord }, { id: string; websiteId: string }>({
      query: ({ id, websiteId }) => ({
        url: `/website-admin/payments/${id}`,
        params: { websiteId },
      }),
      transformResponse: (res: any) => res.data || res,
      providesTags: (_result, _error, { id }) => [{ type: 'WebsitePayment', id }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetAdminPaymentsQuery,
  useGetAdminPaymentByIdQuery,
} = websiteAdminPaymentsApi;
