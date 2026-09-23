import { baseApi } from '../../api/baseApi';
import { ApiResponse } from '@/types/auth';

export interface MeasurementDetail {
  id: string;
  orderNumber: string;
  orderType: string;
  channel: string;
  status: string;
  customer: {
    name: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
  };
  pdMeasurement?: {
    farPdMm?: number | null;
    nearPdMm?: number | null;
    leftPdMm?: number | null;
    rightPdMm?: number | null;
    recorded?: boolean | null;
  } | null;
  products: Array<{
    id: string;
    productId: string;
    name: string;
    variationName?: string | null;
    quantity: number;
    formSections: Array<{
      id: string;
      name: string;
      sortOrder: number;
      fields: Array<{
        id: string;
        label: string;
        fieldType: string;
        options: any;
        isRequired: boolean;
        value: string;
        sortOrder: number;
      }>;
      groups: Array<{
        id: string;
        name: string;
        sortOrder: number;
        fields: Array<{
          id: string;
          label: string;
          fieldType: string;
          options: any;
          isRequired: boolean;
          value: string;
          sortOrder: number;
        }>;
      }>;
    }>;
    status: string;
    currentLevel: { id: string; name: string; status: string } | null;
    currentAssignedEmployee: { id: string; name: string; email: string; phone: string | null } | null;
    levels: Array<{
      id: string;
      levelNumber: number;
      name: string;
      status: string;
      assignedEmployee: { id: string; name: string } | null;
      startedAt: string | null;
      completedAt: string | null;
      durationSeconds: number;
    }>;
  }>;
  accessories: Array<{
    id: string;
    productId: string;
    name: string;
    quantity: number;
  }>;
  technicianWorkflow: {
    status: string;
    currentLevel: { id: string; name: string } | null;
    levels: Array<{
      id: string;
      levelNumber: number;
      name: string;
      status: string;
      assignedEmployee: { id: string; name: string } | null;
      startedAt: string | null;
      completedAt: string | null;
      durationSeconds: number;
    }>;
    assignedTechnician: { id: string; name: string } | null;
  };
  qcWorkflow: {
    status: string;
    assignedQc: { id: string; name: string; email?: string; phone?: string } | null;
    checklist: Array<{
      id: string;
      itemName: string;
      particulars: string | null;
      result: string | null;
      remarks: string | null;
    }>;
    qcAssignmentId: string | null;
  };
}

export const measurementsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMeasurements: builder.query<
      ApiResponse<{ measurements: any[]; pagination: any }>,
      { page: number; limit: number; search?: string; status?: string; fromDate?: string; toDate?: string }
    >({
      query: (params) => {
        const queryParams = new URLSearchParams({
          page: params.page.toString(),
          limit: params.limit.toString(),
        });
        if (params.search) queryParams.append('search', params.search);
        if (params.status && params.status !== 'all') queryParams.append('status', params.status);
        if (params.fromDate) queryParams.append('fromDate', params.fromDate);
        if (params.toDate) queryParams.append('toDate', params.toDate);

        return `/measurements?${queryParams.toString()}`;
      },
      providesTags: ['Order'],
    }),
    getMeasurementById: builder.query<ApiResponse<MeasurementDetail>, string>({
      query: (id) => `/measurements/${id}`,
      providesTags: (result, error, id) => [{ type: 'Order' as const, id }],
    }),
    getEligibleEmployees: builder.query<ApiResponse<Array<{ value: string; label: string }>>, string | { id: string; orderProductId?: string }>({
      query: (arg) => {
        const id = typeof arg === 'string' ? arg : arg.id;
        const orderProductId = typeof arg === 'string' ? undefined : arg.orderProductId;
        const q = orderProductId ? `?orderProductId=${orderProductId}` : '';
        return `/measurements/${id}/eligible-employees${q}`;
      },
      providesTags: (result, error, arg) => {
        const id = typeof arg === 'string' ? arg : arg.id;
        return [{ type: 'Order' as const, id }];
      },
    }),
    assignEmployee: builder.mutation<ApiResponse<any>, { id: string; employeeId: string | null; orderProductId?: string }>({
      query: ({ id, employeeId, orderProductId }) => ({
        url: `/measurements/${id}/assign`,
        method: 'POST',
        body: { employeeId, orderProductId },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Order', id },
        'Order',
      ],
    }),
    completeCurrentLevel: builder.mutation<ApiResponse<any>, { id: string; remarks?: string; orderProductId?: string }>({
      query: ({ id, remarks, orderProductId }) => ({
        url: `/measurements/${id}/next`,
        method: 'POST',
        body: { remarks, orderProductId },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Order', id },
        'Order',
      ],
    }),
    startCurrentLevel: builder.mutation<ApiResponse<any>, { id: string; orderProductId?: string }>({
      query: ({ id, orderProductId }) => ({
        url: `/measurements/${id}/start`,
        method: 'POST',
        body: { orderProductId },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Order', id },
        'Order',
      ],
    }),
    createMeasurement: builder.mutation<ApiResponse<any>, any>({
      query: (body) => ({
        url: '/measurements',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Order'],
    }),
    searchMeasurements: builder.query<ApiResponse<any[]>, string>({
      query: (search) => `/measurements/search-customers?q=${encodeURIComponent(search)}`,
      providesTags: ['Order'],
    }),
    getMeasurementFormDetails: builder.query<ApiResponse<any>, string>({
      query: (id) => `/measurements/${id}/form-details`,
      providesTags: (result, error, id) => [{ type: 'Order', id }],
    }),
    getDashboardAnalytics: builder.query<
      ApiResponse<{
        kpis: {
          totalMeasurements: number;
          activeDistributors: number;
          pendingOrders: number;
          qcPass: number;
        };
        volumeChart: Array<{ label: string; volume: number }>;
        salesChannels: Array<{ name: string; value: number; color: string }>;
      }>,
      { year?: string; month?: string; fromDate?: string; toDate?: string }
    >({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params.year) queryParams.append('year', params.year);
        if (params.month) queryParams.append('month', params.month);
        if (params.fromDate) queryParams.append('fromDate', params.fromDate);
        if (params.toDate) queryParams.append('toDate', params.toDate);
        return `/dashboard/analytics?${queryParams.toString()}`;
      },
      providesTags: ['Order'],
    }),
    revertMeasurement: builder.mutation<ApiResponse<any>, { id: string; remarks?: string }>({
      query: ({ id, remarks }) => ({
        url: `/measurements/${id}/revert`,
        method: 'POST',
        body: { remarks },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Order', id },
        'Order',
      ],
    }),
    updateMeasurement: builder.mutation<ApiResponse<any>, { id: string; body: any }>({
      query: ({ id, body }) => ({
        url: `/measurements/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Order', id },
        'Order',
      ],
    }),
  }),
});

export const {
  useGetMeasurementsQuery,
  useGetMeasurementByIdQuery,
  useGetEligibleEmployeesQuery,
  useAssignEmployeeMutation,
  useCompleteCurrentLevelMutation,
  useStartCurrentLevelMutation,
  useCreateMeasurementMutation,
  useUpdateMeasurementMutation,
  useSearchMeasurementsQuery,
  useLazyGetMeasurementFormDetailsQuery,
  useGetMeasurementFormDetailsQuery,
  useGetDashboardAnalyticsQuery,
  useRevertMeasurementMutation,
} = measurementsApi;
