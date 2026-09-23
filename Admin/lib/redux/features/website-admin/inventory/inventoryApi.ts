import { baseApi } from '../../../api/baseApi';

export interface WebsiteInventoryItem {
  id: string;
  websiteId: string;
  productId: string;
  variantId?: string | null;
  quantity: number;
  lowStockThreshold: number;
  trackQuantity: boolean;
  allowBackorder: boolean;
  backorderLimit?: number | null;
  isLowStock?: boolean;
  isOutOfStock?: boolean;
  updatedAt: string;
  product: {
    id: string;
    title: string;
    slug: string;
    sku?: string | null;
    images?: Array<{ url: string }>;
    imageUrl?: string;
  };
  variant?: {
    id: string;
    sku: string;
    price: number;
    compareAtPrice?: number | null;
    title?: string;
    imageUrl?: string;
    optionValues?: any;
  } | null;
}

export interface AdjustStockPayload {
  websiteId: string;
  inventoryId?: string;
  productId?: string;
  variantId?: string;
  changeType: 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT';
  quantityDelta: number;
  lowStockThreshold?: number;
  allowBackorder?: boolean;
  backorderLimit?: number | null;
  note?: string;
}

export interface InventoryLogItem {
  id: string;
  inventoryId: string;
  changeType: string;
  quantityDelta: number;
  quantityAfter: number;
  note?: string | null;
  createdById?: string | null;
  createdAt: string;
  inventory?: {
    product?: { title: string };
    variant?: { sku: string; title?: string } | null;
  };
}

export const inventoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getInventory: builder.query<
      { items: WebsiteInventoryItem[]; meta: { total: number; page: number; limit: number; totalPages: number } },
      { websiteId?: string; search?: string; stockStatus?: string; page?: number; limit?: number }
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params.websiteId) searchParams.set('websiteId', params.websiteId);
        if (params.search) searchParams.set('search', params.search);
        if (params.stockStatus) searchParams.set('stockStatus', params.stockStatus);
        if (params.page) searchParams.set('page', String(params.page));
        if (params.limit) searchParams.set('limit', String(params.limit));

        return {
          url: `/website-admin/inventory?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      transformResponse: (response: any) => response.data || response,
      providesTags: ['Inventory'],
    }),

    getLowStockItems: builder.query<
      { items: WebsiteInventoryItem[]; meta: { total: number; page: number; limit: number; totalPages: number } },
      { websiteId?: string; page?: number; limit?: number }
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params.websiteId) searchParams.set('websiteId', params.websiteId);
        if (params.page) searchParams.set('page', String(params.page));
        if (params.limit) searchParams.set('limit', String(params.limit));

        return {
          url: `/website-admin/inventory/low-stock?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      transformResponse: (response: any) => response.data || response,
      providesTags: ['Inventory'],
    }),

    adjustStock: builder.mutation<WebsiteInventoryItem, AdjustStockPayload>({
      query: (body) => ({
        url: '/website-admin/inventory/adjust',
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: any) => response.data || response,
      invalidatesTags: ['Inventory', 'InventoryLog', 'Product'],
    }),

    getInventoryLogs: builder.query<
      { items: InventoryLogItem[]; meta: { total: number; page: number; limit: number; totalPages: number } },
      { websiteId?: string; inventoryId?: string; productId?: string; changeType?: string; page?: number; limit?: number }
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params.websiteId) searchParams.set('websiteId', params.websiteId);
        if (params.inventoryId) searchParams.set('inventoryId', params.inventoryId);
        if (params.productId) searchParams.set('productId', params.productId);
        if (params.changeType) searchParams.set('changeType', params.changeType);
        if (params.page) searchParams.set('page', String(params.page));
        if (params.limit) searchParams.set('limit', String(params.limit));

        return {
          url: `/website-admin/inventory/logs?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      transformResponse: (response: any) => response.data || response,
      providesTags: ['InventoryLog'],
    }),
  }),
});

export const {
  useGetInventoryQuery,
  useGetLowStockItemsQuery,
  useAdjustStockMutation,
  useGetInventoryLogsQuery,
} = inventoryApi;
