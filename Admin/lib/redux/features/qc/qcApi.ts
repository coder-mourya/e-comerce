import { baseApi } from '../../api/baseApi';
import { ApiResponse } from '@/types/auth';

export const qcApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getQcAssignments: builder.query<ApiResponse<any[]>, { qcUserId?: string }>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params.qcUserId) queryParams.append('qcUserId', params.qcUserId);
        return `/qc/assignments?${queryParams.toString()}`;
      },
      providesTags: ['QC'],
    }),
    assignQc: builder.mutation<ApiResponse<any>, { orderProductId: string; qcUserId: string }>({
      query: (body) => ({
        url: '/qc/assign',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QC', 'Order'],
    }),
    submitQcResults: builder.mutation<ApiResponse<any>, { qcAssignmentId: string; results: { checklistItemId: string; result: 'OK' | 'NOT_OK'; remarks?: string }[] }>({
      query: (body) => ({
        url: '/qc/results',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QC'],
    }),
    getQcTemplates: builder.query<ApiResponse<any[]>, { productId?: string }>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params.productId) queryParams.append('productId', params.productId);
        return `/qc/templates?${queryParams.toString()}`;
      },
      providesTags: ['QC'],
    }),
  }),
});

export const {
  useGetQcAssignmentsQuery,
  useAssignQcMutation,
  useSubmitQcResultsMutation,
  useGetQcTemplatesQuery,
} = qcApi;
