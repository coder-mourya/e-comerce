import { baseApi } from '../../api/baseApi';
import { ApiResponse } from '@/types/auth';

export const technicianApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTechnicianAssignments: builder.query<ApiResponse<any[]>, { technicianId?: string }>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params.technicianId) queryParams.append('technicianId', params.technicianId);
        return `/technician/assignments?${queryParams.toString()}`;
      },
      providesTags: ['Technician'],
    }),
    assignTechnician: builder.mutation<ApiResponse<any>, { orderProductId: string; technicianId: string }>({
      query: (body) => ({
        url: '/technician/assign',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Technician', 'Order'],
    }),
    updateStepStatus: builder.mutation<ApiResponse<any>, { assignmentId: string; stepNumber: number; status: string; remarks?: string }>({
      query: ({ assignmentId, stepNumber, status, remarks }) => ({
        url: `/technician/assignments/${assignmentId}/steps/${stepNumber}`,
        method: 'PATCH',
        body: { status, remarks },
      }),
      invalidatesTags: ['Technician'],
    }),
  }),
});

export const {
  useGetTechnicianAssignmentsQuery,
  useAssignTechnicianMutation,
  useUpdateStepStatusMutation,
} = technicianApi;
