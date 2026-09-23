"use client";

import React, { useState } from 'react';
import { useWebsiteContext } from '@/config/WebsiteContext';
import {
  useGetInventoryQuery,
  useGetLowStockItemsQuery,
  useAdjustStockMutation,
  useGetInventoryLogsQuery,
  WebsiteInventoryItem,
} from '@/lib/redux/features/website-admin/inventory/inventoryApi';
import {
  Warehouse,
  AlertTriangle,
  PackageX,
  PackageCheck,
  Search,
  SlidersHorizontal,
  History,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Plus,
  Minus,
  Edit3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { showToast } from '@/lib/toast';

export default function InventoryPage() {
  const { activeWebsite } = useWebsiteContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);

  // RTK Query hooks
  const { data: inventoryData, isLoading, refetch } = useGetInventoryQuery(
    {
      websiteId: activeWebsite?.id,
      search: searchTerm || undefined,
      stockStatus: lowStockOnly ? 'LOW_STOCK' : undefined,
      page,
      limit: 15,
    },
    { skip: !activeWebsite }
  );

  const { data: lowStockData } = useGetLowStockItemsQuery(
    { websiteId: activeWebsite?.id },
    { skip: !activeWebsite }
  );

  const [adjustStock, { isLoading: isAdjusting }] = useAdjustStockMutation();

  // Stock Adjustment Modal state
  const [adjustModal, setAdjustModal] = useState<{ open: boolean; item: WebsiteInventoryItem | null }>({
    open: false,
    item: null,
  });
  const [changeType, setChangeType] = useState<'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT'>('STOCK_IN');
  const [quantityDelta, setQuantityDelta] = useState<string>('10');
  const [lowStockThreshold, setLowStockThreshold] = useState<string>('5');
  const [allowBackorder, setAllowBackorder] = useState<boolean>(false);
  const [backorderLimit, setBackorderLimit] = useState<string>('10');
  const [note, setNote] = useState<string>('');

  // Audit Logs Modal state
  const [logsModal, setLogsModal] = useState<{ open: boolean; inventoryId: string | null; productTitle?: string }>({
    open: false,
    inventoryId: null,
  });

  const { data: logsData, isLoading: logsLoading } = useGetInventoryLogsQuery(
    {
      websiteId: activeWebsite?.id,
      inventoryId: logsModal.inventoryId || undefined,
      limit: 20,
    },
    { skip: !logsModal.open || !activeWebsite }
  );

  const handleOpenAdjustModal = (item: WebsiteInventoryItem) => {
    setAdjustModal({ open: true, item });
    setChangeType('STOCK_IN');
    setQuantityDelta('10');
    setLowStockThreshold(String(item.lowStockThreshold || 5));
    setAllowBackorder(item.allowBackorder || false);
    setBackorderLimit(String(item.backorderLimit ?? 10));
    setNote('');
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModal.item || !activeWebsite) return;
    if (!note.trim()) {
      showToast.error('Reason / audit note is required for stock adjustment');
      return;
    }

    const deltaNum = Number(quantityDelta);
    if (isNaN(deltaNum) || (changeType !== 'ADJUSTMENT' && deltaNum <= 0)) {
      showToast.error('Please enter a valid numeric quantity delta');
      return;
    }

    try {
      await adjustStock({
        websiteId: activeWebsite.id,
        productId: adjustModal.item.productId,
        variantId: adjustModal.item.variantId || undefined,
        changeType,
        quantityDelta: deltaNum,
        lowStockThreshold: Number(lowStockThreshold) || 5,
        allowBackorder,
        backorderLimit: allowBackorder ? (Number(backorderLimit) || 10) : null,
        note: note.trim(),
      }).unwrap();

      showToast.success('Stock quantity updated and audit log recorded');
      setAdjustModal({ open: false, item: null });
    } catch (err: any) {
      showToast.error(err?.data?.error?.message || err?.message || 'Failed to adjust stock');
    }
  };

  const items = inventoryData?.items || [];
  const meta = inventoryData?.meta || { total: 0, page: 1, limit: 15, totalPages: 1 };
  const totalLowStockCount = lowStockData?.meta?.total || lowStockData?.items?.length || 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Warehouse className="h-6 w-6 text-indigo-600" />
            Inventory & Stock Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track stock levels, set low-stock alert thresholds, and inspect immutable movement audit logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => refetch()}
            className="rounded-xl gap-2 text-xs font-bold border-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button
            variant="outline"
            onClick={() => setLogsModal({ open: true, inventoryId: null, productTitle: 'All Products Audit Logs' })}
            className="rounded-xl gap-2 text-xs font-bold bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
          >
            <History className="h-3.5 w-3.5" />
            Global Audit Logs
          </Button>
        </div>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Tracked SKUs</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{meta.total}</p>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <PackageCheck className="h-6 w-6" />
          </div>
        </div>

        <div
          onClick={() => setLowStockOnly(!lowStockOnly)}
          className={`p-5 rounded-3xl border shadow-xs flex items-center justify-between cursor-pointer transition-all ${
            lowStockOnly ? 'bg-amber-500 text-white border-amber-600 ring-2 ring-amber-500/30' : 'bg-white border-slate-200/80'
          }`}
        >
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider ${lowStockOnly ? 'text-amber-100' : 'text-slate-400'}`}>
              Low Stock Alerts
            </p>
            <p className={`text-2xl font-black mt-1 ${lowStockOnly ? 'text-white' : 'text-amber-600'}`}>
              {totalLowStockCount}
            </p>
          </div>
          <div className={`p-3 rounded-2xl ${lowStockOnly ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-600'}`}>
            <AlertTriangle className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Out of Stock SKUs</p>
            <p className="text-2xl font-black text-rose-600 mt-1">
              {items.filter((i) => i.isOutOfStock).length}
            </p>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
            <PackageX className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search product title or SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 text-xs rounded-xl h-10 border-slate-200 bg-slate-50/50"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            type="button"
            variant={lowStockOnly ? 'default' : 'outline'}
            onClick={() => setLowStockOnly(!lowStockOnly)}
            className={`rounded-xl text-xs font-bold gap-1.5 h-10 ${
              lowStockOnly ? 'bg-amber-600 text-white hover:bg-amber-700' : 'border-slate-200'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {lowStockOnly ? 'Showing Low Stock Only' : 'Filter Low Stock'}
          </Button>
        </div>
      </div>

      {/* Main Stock Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-xs font-medium">Loading inventory data...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Warehouse className="h-10 w-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No inventory items found</p>
            <p className="text-xs text-slate-400">Try adjusting your search terms or filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-4 pl-6">Product / SKU</th>
                  <th className="p-4">Variant Details</th>
                  <th className="p-4">Current Stock</th>
                  <th className="p-4">Low Stock Alert</th>
                  <th className="p-4">Stock Status</th>
                  <th className="p-4 text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {items.map((item) => {
                  const image = item.variant?.imageUrl || item.product?.images?.[0]?.url;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 pl-6 flex items-center gap-3">
                        {image ? (
                          <img src={image} alt="Thumbnail" className="h-10 w-10 object-cover rounded-xl border border-slate-200 flex-shrink-0" />
                        ) : (
                          <div className="h-10 w-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 flex-shrink-0">
                            <Warehouse className="h-5 w-5" />
                          </div>
                        )}
                        <div>
                          <p className="font-extrabold text-slate-900">{item.product?.title}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">SKU: {item.variant?.sku || 'N/A'}</p>
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 font-bold text-slate-700 text-[11px]">
                          {item.variant?.title || 'Base Product'}
                        </span>
                      </td>

                      <td className="p-4">
                        <span className={`text-base font-black ${item.isOutOfStock ? 'text-rose-600' : item.isLowStock ? 'text-amber-600' : 'text-emerald-700'}`}>
                          {item.quantity}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-normal">units</span>
                      </td>

                      <td className="p-4 font-semibold text-slate-600">
                        <div>Threshold: <span className="font-bold text-slate-900">{item.lowStockThreshold}</span></div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {item.allowBackorder
                            ? `Backorders: Max ${item.backorderLimit ?? '∞'}`
                            : 'Backorders: Disabled'}
                        </div>
                      </td>

                      <td className="p-4">
                        {item.isOutOfStock ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-700 border border-rose-200">
                            Out of Stock
                          </span>
                        ) : item.isLowStock ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-700 border border-amber-200">
                            Low Stock Alert
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-700 border border-emerald-200">
                            In Stock
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            onClick={() => handleOpenAdjustModal(item)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-[11px] h-8 px-3 gap-1 shadow-xs"
                          >
                            <Edit3 className="h-3 w-3" />
                            Adjust Stock
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              setLogsModal({
                                open: true,
                                inventoryId: item.id,
                                productTitle: `${item.product?.title} (${item.variant?.sku || 'Base SKU'})`,
                              })
                            }
                            className="rounded-xl text-[11px] h-8 px-2.5 border-slate-200 text-slate-600 hover:bg-slate-100"
                            title="View Stock Movement Audit Trail"
                          >
                            <History className="h-3.5 w-3.5" />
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

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50 text-xs font-bold text-slate-600">
            <span>
              Page {meta.page} of {meta.totalPages} ({meta.total} items)
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="h-8 text-xs rounded-xl"
              >
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 text-xs rounded-xl"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Stock Adjustment Modal */}
      <AppModal
        open={adjustModal.open}
        onOpenChange={(open) => setAdjustModal((prev) => ({ ...prev, open }))}
        title={`Adjust Stock — ${adjustModal.item?.product?.title || ''}`}
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4 pt-2">
          {/* Current Stock Banner */}
          <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex justify-between items-center">
            <div>
              <p className="text-xs text-indigo-700 font-bold">Current Stock Quantity</p>
              <p className="text-2xl font-black text-indigo-900">{adjustModal.item?.quantity || 0} units</p>
            </div>
            <div className="text-right text-[11px] font-semibold text-indigo-800">
              <p>SKU: {adjustModal.item?.variant?.sku || 'N/A'}</p>
              <p>Threshold: {adjustModal.item?.lowStockThreshold || 5}</p>
            </div>
          </div>

          {/* Change Type Switcher */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700">Movement Mode</Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setChangeType('STOCK_IN')}
                className={`py-2 px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5 transition-all ${
                  changeType === 'STOCK_IN'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Plus className="h-4 w-4" />
                Stock In
              </button>

              <button
                type="button"
                onClick={() => setChangeType('STOCK_OUT')}
                className={`py-2 px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5 transition-all ${
                  changeType === 'STOCK_OUT'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Minus className="h-4 w-4" />
                Stock Out
              </button>

              <button
                type="button"
                onClick={() => setChangeType('ADJUSTMENT')}
                className={`py-2 px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5 transition-all ${
                  changeType === 'ADJUSTMENT'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Edit3 className="h-4 w-4" />
                Set Total
              </button>
            </div>
          </div>

          {/* Quantity & Threshold */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">
                {changeType === 'ADJUSTMENT' ? 'New Total Quantity' : 'Quantity Units'}
              </Label>
              <Input
                type="number"
                value={quantityDelta}
                onChange={(e) => setQuantityDelta(e.target.value)}
                placeholder="Enter quantity"
                required
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Low Stock Alert Threshold</Label>
              <Input
                type="number"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                placeholder="5"
                className="text-xs"
              />
            </div>
          </div>

          {/* Allow Backorders Switch & Limit */}
          <div className="pt-1 space-y-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowBackorder}
                onChange={(e) => setAllowBackorder(e.target.checked)}
                className="h-4 w-4 text-indigo-600 rounded"
              />
              Allow backorders when stock is zero
            </label>

            {allowBackorder && (
              <div className="pl-6 space-y-1.5 border-l-2 border-indigo-500">
                <Label className="text-xs font-semibold text-slate-700">Max Backorder Limit (Pre-order Cap)</Label>
                <Input
                  type="number"
                  value={backorderLimit}
                  onChange={(e) => setBackorderLimit(e.target.value)}
                  placeholder="10"
                  min="1"
                  className="text-xs bg-white"
                />
                <p className="text-[10px] text-slate-400">
                  Maximum negative units allowed (e.g. 10 means max 10 pre-orders accepted before auto Out-of-Stock).
                </p>
              </div>
            )}
          </div>

          {/* Mandatory Reason Note */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700">
              Reason / Audit Note <span className="text-rose-500">*</span>
            </Label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Enter reason (e.g. Received shipment #1042, Physical audit count difference)"
              required
              className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[70px]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAdjustModal({ open: false, item: null })}
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isAdjusting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs"
            >
              {isAdjusting ? 'Updating Stock...' : 'Save Stock Adjustment'}
            </Button>
          </div>
        </form>
      </AppModal>

      {/* Audit Trail History Modal */}
      <AppModal
        open={logsModal.open}
        onOpenChange={(open) => setLogsModal((prev) => ({ ...prev, open }))}
        title={`Stock Movement Audit Logs ${logsModal.productTitle ? `— ${logsModal.productTitle}` : ''}`}
      >
        <div className="space-y-4 pt-2">
          {logsLoading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading stock audit trail...</div>
          ) : logsData?.items?.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 font-medium">No stock movement logs recorded yet.</div>
          ) : (
            <div className="max-h-[60vh] overflow-y-auto space-y-2 pr-1">
              {logsData?.items?.map((log) => {
                const isPositive = log.quantityDelta >= 0;
                return (
                  <div key={log.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-xl flex-shrink-0 ${isPositive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {isPositive ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900">{log.changeType.replace('_', ' ')}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-600 text-[11px] mt-0.5 font-medium">{log.note || 'No note provided'}</p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                          Product: {log.inventory?.product?.title} ({log.inventory?.variant?.sku || 'Base SKU'})
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className={`text-sm font-black ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {isPositive ? `+${log.quantityDelta}` : log.quantityDelta}
                      </p>
                      <p className="text-[10px] text-slate-400">After: {log.quantityAfter} units</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLogsModal({ open: false, inventoryId: null })}
              className="rounded-xl text-xs"
            >
              Close
            </Button>
          </div>
        </div>
      </AppModal>
    </div>
  );
}
