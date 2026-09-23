import { api } from '../api';

export interface Website {
  id: string;
  name: string;
  code: string;
  domain?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  logoUrl?: string | null;
  supportEmail?: string | null;
  supportPhone?: string | null;
  currency: string;
  createdAt: string;
  updatedAt: string;
  settings?: Array<{ id: string; key: string; value: any }>;
  _count?: {
    subadmins: number;
    customers: number;
    products: number;
    orders: number;
  };
}

export interface WebsiteAdminPreference {
  userId: string;
  lastLocation: 'EXISTING_ADMIN' | 'WEBSITE_ADMIN';
  lastSelectedWebsiteId?: string | null;
}

export interface WebsiteSubadmin {
  id: string;
  websiteId: string;
  name: string;
  email: string;
  phone?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  lastLoginAt?: string | null;
  createdAt: string;
  website?: {
    id: string;
    name: string;
    code: string;
  };
}

export interface WebsiteCategory {
  id: string;
  websiteId: string;
  parentId?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder: number;
  isVisible: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  createdAt: string;
  updatedAt: string;
  parent?: { id: string; name: string; slug: string } | null;
  children?: WebsiteCategory[];
  _count?: { products: number; children?: number };
}

export interface WebsiteProductOptionValue {
  id?: string;
  value: string;
  position?: number;
}

export interface WebsiteProductOption {
  id?: string;
  name: string;
  position?: number;
  values: WebsiteProductOptionValue[];
}

export interface WebsiteProductVariant {
  id?: string;
  title?: string;
  sku?: string | null;
  barcode?: string | null;
  price: number;
  compareAtPrice?: number | null;
  costPrice?: number | null;
  weight?: number | null;
  imageUrl?: string | null;
  isAvailable?: boolean;
  optionValues?: Record<string, string>;
}

export interface WebsiteProductImage {
  id?: string;
  url: string;
  imageKey?: string | null;
  altText?: string | null;
  sortOrder?: number;
  isPrimary?: boolean;
}

export interface WebsiteProduct {
  id: string;
  websiteId: string;
  categoryId?: string | null;
  title: string;
  slug: string;
  description?: string | null;
  specifications?: Record<string, any> | null;
  brand?: string | null;
  tags?: string[] | null;
  basePrice: number;
  compareAtPrice?: number | null;
  sku?: string | null;
  barcode?: string | null;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  isVisible: boolean;
  isFeatured: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  category?: { id: string; name: string; slug: string } | null;
  options?: WebsiteProductOption[];
  variants?: WebsiteProductVariant[];
  images?: WebsiteProductImage[];
  _count?: { variants: number; images: number };
}

export const websiteAdminApi = {
  // Websites
  getWebsites: async () => {
    const res = await api.get<Website[]>('/website-admin/websites');
    return res.data || [];
  },

  getWebsiteById: async (id: string) => {
    const res = await api.get<Website>(`/website-admin/websites/${id}`);
    return res.data;
  },

  createWebsite: async (data: {
    name: string;
    code: string;
    domain?: string | null;
    status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
    supportEmail?: string | null;
    supportPhone?: string | null;
    currency?: string;
  }) => {
    const res = await api.post<Website>('/website-admin/websites', data);
    return res.data;
  },

  updateWebsite: async (id: string, data: Partial<Website>) => {
    const res = await api.put<Website>(`/website-admin/websites/${id}`, data);
    return res.data;
  },

  updateWebsiteSetting: async (websiteId: string, key: string, value: any) => {
    const res = await api.post(`/website-admin/websites/${websiteId}/settings`, { key, value });
    return res.data;
  },

  // Admin Preference / Switcher
  getAdminPreference: async () => {
    const res = await api.get<WebsiteAdminPreference>('/admin/location-preference');
    return res.data;
  },

  updateAdminPreference: async (data: {
    lastLocation?: 'EXISTING_ADMIN' | 'WEBSITE_ADMIN';
    lastSelectedWebsiteId?: string | null;
  }) => {
    const res = await api.put<WebsiteAdminPreference>('/admin/location-preference', data);
    return res.data;
  },

  // Subadmin Management
  getSubadmins: async (websiteId?: string) => {
    const endpoint = websiteId
      ? `/website-admin/subadmins?websiteId=${websiteId}`
      : '/website-admin/subadmins';
    const res = await api.get<WebsiteSubadmin[]>(endpoint);
    return res.data || [];
  },

  createSubadmin: async (data: {
    websiteId: string;
    name: string;
    email: string;
    phone?: string | null;
  }) => {
    const res = await api.post<{ subadmin: WebsiteSubadmin; temporaryPassword: string }>(
      '/website-admin/subadmins',
      data
    );
    return res.data;
  },

  updateSubadminStatus: async (id: string, status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED') => {
    const res = await api.patch<WebsiteSubadmin>(`/website-admin/subadmins/${id}/status`, { status });
    return res.data;
  },

  // Subadmin Auth
  subadminLogin: async (data: { email: string; password: string; websiteId?: string }) => {
    const res = await api.post<{ user: any; tokens: { accessToken: string } }>(
      '/subadmin/auth/login',
      data
    );
    return res.data;
  },

  // Categories
  getCategories: async (websiteId?: string) => {
    const endpoint = websiteId ? `/website-admin/categories?websiteId=${websiteId}` : '/website-admin/categories';
    const res = await api.get<{ flat: WebsiteCategory[]; tree: WebsiteCategory[] }>(endpoint);
    return res.data || { flat: [], tree: [] };
  },

  getCategoryById: async (id: string) => {
    const res = await api.get<WebsiteCategory>(`/website-admin/categories/${id}`);
    return res.data;
  },

  createCategory: async (data: Partial<WebsiteCategory>) => {
    const res = await api.post<WebsiteCategory>('/website-admin/categories', data);
    return res.data;
  },

  updateCategory: async (id: string, data: Partial<WebsiteCategory>) => {
    const res = await api.put<WebsiteCategory>(`/website-admin/categories/${id}`, data);
    return res.data;
  },

  deleteCategory: async (id: string) => {
    const res = await api.delete(`/website-admin/categories/${id}`);
    return res.data;
  },

  // Products
  getProducts: async (params?: {
    websiteId?: string;
    categoryId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.websiteId) queryParams.set('websiteId', params.websiteId);
    if (params?.categoryId) queryParams.set('categoryId', params.categoryId);
    if (params?.status) queryParams.set('status', params.status);
    if (params?.search) queryParams.set('search', params.search);
    if (params?.page) queryParams.set('page', params.page.toString());
    if (params?.limit) queryParams.set('limit', params.limit.toString());

    const queryString = queryParams.toString();
    const endpoint = queryString ? `/website-admin/products?${queryString}` : '/website-admin/products';
    const res = await api.get<{ items: WebsiteProduct[]; meta: { total: number; page: number; limit: number; totalPages: number } }>(endpoint);
    return res.data || { items: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0 } };
  },

  getProductById: async (id: string) => {
    const res = await api.get<WebsiteProduct>(`/website-admin/products/${id}`);
    return res.data;
  },

  createProduct: async (data: Partial<WebsiteProduct>) => {
    const res = await api.post<WebsiteProduct>('/website-admin/products', data);
    return res.data;
  },

  updateProduct: async (id: string, data: Partial<WebsiteProduct>) => {
    const res = await api.put<WebsiteProduct>(`/website-admin/products/${id}`, data);
    return res.data;
  },

  deleteProduct: async (id: string) => {
    const res = await api.delete(`/website-admin/products/${id}`);
    return res.data;
  },

  // Storage (MinIO Reusable Object Storage)
  uploadStorageImage: async (file: File, folder: string = 'products') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const res = await api.postForm<{ url: string; key: string }>(
      `/website-admin/storage/upload?folder=${folder}`,
      formData
    );
    return res.data!;
  },

  deleteStorageImage: async (key: string) => {
    const res = await api.delete<{ deleted: boolean; key: string }>('/website-admin/storage/images', { key });
    return res.data;
  },
};
