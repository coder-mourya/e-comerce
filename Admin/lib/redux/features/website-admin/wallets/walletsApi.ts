import { baseApi } from '../../../api/baseApi';

export interface WebsiteWalletCustomer {
  id: string;
  firstName: string;
  lastName?: string | null;
  email: string;
  phone?: string | null;
}

export interface WebsiteWalletRecord {
  id: string;
  websiteId: string;
  customerId: string;
  balance: number;
  currency: string;
  isBlocked: boolean;
  blockedReason?: string | null;
  blockedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: WebsiteWalletCustomer;
  _count?: {
    transactions: number;
  };
}

export interface WebsiteWalletTransactionRecord {
  id: string;
  walletId: string;
  transactionType: 'TOPUP' | 'ORDER_PAYMENT' | 'REFUND_CREDIT' | 'ADMIN_ADJUSTMENT' | 'CANCELLATION_CREDIT';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  referenceOrderId?: string | null;
  referenceRefundId?: string | null;
  description?: string | null;
  metadata?: any;
  createdAt: string;
  referenceOrder?: { id: string; orderNumber: string; totalAmount: number } | null;
  referenceRefund?: { id: string; refundNumber: string; amount: number } | null;
}

export interface AdminWalletsQueryParams {
  websiteId: string;
  customerId?: string;
  search?: string;
  isBlocked?: string;
  page?: number;
  limit?: number;
}

export interface AdminWalletsResponse {
  wallets: WebsiteWalletRecord[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  summary: {
    totalBalance: number;
    totalWallets: number;
    blockedWallets: number;
    activeWallets: number;
  };
}

export interface AdminAdjustWalletInput {
  websiteId: string;
  customerId: string;
  amount: number;
  type: 'CREDIT' | 'DEBIT';
  reason: string;
}

export interface AdminBlockWalletInput {
  websiteId: string;
  customerId: string;
  isBlocked: boolean;
  reason?: string;
}

export const websiteAdminWalletsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminWallets: builder.query<AdminWalletsResponse, AdminWalletsQueryParams>({
      query: (params) => ({
        url: '/website-admin/wallets',
        params,
      }),
      transformResponse: (res: any) => res.data || res,
      providesTags: ['WebsitePayment'],
    }),

    adjustWalletBalance: builder.mutation<{ wallet: WebsiteWalletRecord; transaction: WebsiteWalletTransactionRecord }, AdminAdjustWalletInput>({
      query: (body) => ({
        url: '/website-admin/wallets/adjust',
        method: 'POST',
        body,
      }),
      transformResponse: (res: any) => res.data || res,
      invalidatesTags: ['WebsitePayment', 'Customer'],
    }),

    toggleWalletBlockStatus: builder.mutation<WebsiteWalletRecord, AdminBlockWalletInput>({
      query: (body) => ({
        url: '/website-admin/wallets/block',
        method: 'POST',
        body,
      }),
      transformResponse: (res: any) => res.data || res,
      invalidatesTags: ['WebsitePayment', 'Customer'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetAdminWalletsQuery,
  useAdjustWalletBalanceMutation,
  useToggleWalletBlockStatusMutation,
} = websiteAdminWalletsApi;
