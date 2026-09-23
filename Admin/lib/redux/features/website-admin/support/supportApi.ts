import { baseApi } from '../../../api/baseApi';

export interface WebsiteSupportCustomer {
  id: string;
  firstName: string;
  lastName?: string | null;
  email: string;
  phone?: string | null;
}

export interface WebsiteSupportMessageRecord {
  id: string;
  ticketId: string;
  senderType: 'CUSTOMER' | 'ADMIN' | 'SUBADMIN' | 'SYSTEM';
  senderId?: string | null;
  message: string;
  attachments?: any;
  createdAt: string;
}

export interface WebsiteSupportTicketRecord {
  id: string;
  websiteId: string;
  ticketNumber: string;
  customerId: string;
  orderId?: string | null;
  subject: string;
  category?: string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  createdAt: string;
  updatedAt: string;
  customer: WebsiteSupportCustomer;
  order?: {
    id: string;
    orderNumber: string;
    totalAmount: number;
  } | null;
  messages: WebsiteSupportMessageRecord[];
}

export interface AdminInquiriesQueryParams {
  websiteId: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdminInquiriesResponse {
  tickets: WebsiteSupportTicketRecord[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  summary: {
    totalTickets: number;
    openTickets: number;
    inProgressTickets: number;
    resolvedTickets: number;
  };
}

export interface AdminReplyEmailInput {
  ticketId: string;
  replyMessage: string;
  updateStatus?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
}

export const websiteAdminSupportApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminInquiries: builder.query<AdminInquiriesResponse, AdminInquiriesQueryParams>({
      query: (params) => ({
        url: '/website-admin/support/inquiries',
        params,
      }),
      transformResponse: (res: any) => res.data || res,
      providesTags: ['SupportTicket'],
    }),

    sendAdminEmailReply: builder.mutation<{ ticket: WebsiteSupportTicketRecord; emailSent: boolean }, AdminReplyEmailInput>({
      query: (body) => ({
        url: '/website-admin/support/reply',
        method: 'POST',
        body,
      }),
      transformResponse: (res: any) => res.data || res,
      invalidatesTags: ['SupportTicket'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetAdminInquiriesQuery,
  useSendAdminEmailReplyMutation,
} = websiteAdminSupportApi;
