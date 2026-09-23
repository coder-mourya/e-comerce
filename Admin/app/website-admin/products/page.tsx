"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useWebsiteContext } from '@/config/WebsiteContext';
import { websiteAdminApi, WebsiteProduct, WebsiteCategory } from '@/lib/api/websiteAdmin';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  Tag,
  Layers,
  Filter,
  CheckCircle2,
  Clock,
  Archive,
} from 'lucide-react';
import { showToast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';

export default function ProductsListPage() {
  const router = useRouter();
  const { activeWebsite } = useWebsiteContext();
  const [products, setProducts] = useState<WebsiteProduct[]>([]);
  const [categories, setCategories] = useState<WebsiteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Delete State
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; product: WebsiteProduct | null }>({
    open: false,
    product: null,
  });
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    if (!activeWebsite) return;
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        websiteAdminApi.getProducts({
          websiteId: activeWebsite.id,
          categoryId: selectedCategory || undefined,
          status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
          search: searchTerm || undefined,
          page,
          limit: 15,
        }),
        websiteAdminApi.getCategories(activeWebsite.id),
      ]);

      setProducts(prodRes.items || []);
      setTotalPages(prodRes.meta?.totalPages || 1);
      setTotalCount(prodRes.meta?.total || 0);
      setCategories(catRes.flat || []);
    } catch (err) {
      console.error('Failed to load products data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeWebsite, selectedCategory, selectedStatus, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteModal.product) return;
    try {
      setDeleting(true);
      await websiteAdminApi.deleteProduct(deleteModal.product.id);
      showToast.success('Product deleted successfully');
      setDeleteModal({ open: false, product: null });
      await loadData();
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to delete product');
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED') => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
            <CheckCircle2 className="h-3 w-3" />
            Active
          </span>
        );
      case 'DRAFT':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
            <Clock className="h-3 w-3" />
            Draft
          </span>
        );
      case 'ARCHIVED':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
            <Archive className="h-3 w-3" />
            Archived
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2 tracking-tight">
            <Package className="h-6 w-6 text-indigo-600" />
            Product Catalog & Variation Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage dental product listings, SKU matrix combinations, base prices, specifications, and gallery media.
          </p>
        </div>

        <Link href="/website-admin/products/create">
          <Button
            disabled={!activeWebsite}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl gap-2 shadow-md shadow-indigo-600/20"
          >
            <Plus className="h-4 w-4" />
            Add New Product
          </Button>
        </Link>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
            {['ALL', 'ACTIVE', 'DRAFT', 'ARCHIVED'].map((st) => (
              <button
                key={st}
                onClick={() => {
                  setSelectedStatus(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  selectedStatus === st
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All Products' : st}
              </button>
            ))}
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-64">
              <Search className="h-4 w-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search SKU, name, brand..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </form>

            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-48 h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-700"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Product List Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400 font-medium">Loading catalog products...</div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No products found. Click "Add New Product" to create one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Product Details</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price / SKU</th>
                  <th className="py-3.5 px-4">Variants</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {products.map((prod) => {
                  const primaryImg = prod.images?.[0]?.url;
                  const variantCount = prod._count?.variants || 0;

                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* Title & Image */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {primaryImg ? (
                            <img
                              src={primaryImg}
                              alt={prod.title}
                              className="h-11 w-11 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                            />
                          ) : (
                            <div className="h-11 w-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
                              <Package className="h-5 w-5" />
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate max-w-xs">{prod.title}</div>
                            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-400">
                              {prod.brand && <span className="font-semibold text-slate-600">{prod.brand}</span>}
                              <span>•</span>
                              <span className="font-mono text-[11px]">/{prod.slug}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4">
                        {prod.category ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                            <Tag className="h-3 w-3" />
                            {prod.category.name}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Uncategorized</span>
                        )}
                      </td>

                      {/* Price & SKU */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">
                          ₹{Number(prod.basePrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </div>
                        {prod.sku && <div className="text-xs font-mono text-slate-400">SKU: {prod.sku}</div>}
                      </td>

                      {/* Variants */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                          <Layers className="h-3.5 w-3.5 text-slate-500" />
                          {variantCount} {variantCount === 1 ? 'Variant' : 'Variants'}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">{getStatusBadge(prod.status)}</td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/website-admin/products/${prod.id}`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-slate-600 hover:text-indigo-600 rounded-lg"
                              title="Edit Product"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          </Link>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteModal({ open: true, product: prod })}
                            className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 rounded-lg"
                            title="Delete Product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-100 bg-slate-50/50">
            <span className="text-xs text-slate-500 font-semibold">
              Showing page {page} of {totalPages} ({totalCount} total products)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="h-8 text-xs font-bold"
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 text-xs font-bold"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AppModal
        open={deleteModal.open}
        onOpenChange={(op: boolean) => setDeleteModal((prev) => ({ ...prev, open: op }))}
        title="Delete Product"
        description={`Are you sure you want to delete product "${deleteModal.product?.title}"? All SKU variants and gallery images will also be removed.`}
      >
        <div className="pt-3 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteModal({ open: false, product: null })}>
            Cancel
          </Button>
          <Button
            onClick={handleDelete}
            disabled={deleting}
            className="bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl"
          >
            {deleting ? 'Deleting...' : 'Confirm Delete'}
          </Button>
        </div>
      </AppModal>
    </div>
  );
}
