import { baseApi } from '../../../api/baseApi';

export interface RecentOrderRecord {
  id: string;
  orderNumber: string;
  totalAmount: number | string;
  currency: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  customer?: {
    id: string;
    firstName: string;
    lastName?: string | null;
    email: string;
  } | null;
}

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  activeCustomers: number;
  pendingSupportTickets: number;
  totalProducts: number;
  totalSubadmins: number;
  lowStockCount: number;
  recentOrders: RecentOrderRecord[];
}

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardStats: builder.query<DashboardStats, { websiteId: string }>({
      query: ({ websiteId }) => ({
        url: `/website-admin/dashboard/stats?websiteId=${websiteId}`,
        method: 'GET',
      }),
      transformResponse: (response: any) => {
        if (response && response.data) {
          return response.data;
        }
        return response;
      },
      providesTags: ['Order', 'SupportTicket', 'Customer'],
    }),
  }),
});

export const { useGetDashboardStatsQuery } = dashboardApi;
