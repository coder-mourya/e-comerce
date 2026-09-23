"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWebsiteContext } from '@/config/WebsiteContext';
import {
  useGetAdminOrdersQuery,
  useUpdateOrderStatusMutation,
  WebsiteOrder,
} from '@/lib/redux/features/website-admin/orders/ordersApi';
import {
  ShoppingCart,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Package,
  Truck,
  XCircle,
  Eye,
  RefreshCw,
  Edit3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';
import { Select } from 'antd';
import { showToast } from '@/lib/toast';

export default function WebsiteAdminOrdersPage() {
  const router = useRouter();
  const { activeWebsite } = useWebsiteContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [paymentFilter, setPaymentFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  // Selected Order for Detail Modal
  const [selectedOrder, setSelectedOrder] = useState<WebsiteOrder | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Status Update Modal
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [newOrderStatus, setNewOrderStatus] = useState<string>('CONFIRMED');
  const [newPaymentStatus, setNewPaymentStatus] = useState<string>('PAID');
  const [newFulfillmentStatus, setNewFulfillmentStatus] = useState<string>('UNFULFILLED');
  const [statusRemarks, setStatusRemarks] = useState('');

  // RTK Query
  const { data: ordersData, isLoading, refetch } = useGetAdminOrdersQuery(
    {
      websiteId: activeWebsite?.id,
      search: searchTerm || undefined,
      status: statusFilter || undefined,
      paymentStatus: paymentFilter || undefined,
      page,
      limit: 15,
    },
    { skip: !activeWebsite }
  );

  const [updateOrderStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation();

  const orders = ordersData?.orders || [];
  const meta = ordersData?.meta || { total: 0, page: 1, limit: 15, totalPages: 1 };

  const handleOpenDetail = (order: WebsiteOrder) => {
    router.push(`/website-admin/orders/${order.id}`);
  };

  const handleOpenStatusModal = (order: WebsiteOrder) => {
    setSelectedOrder(order);
    setNewOrderStatus(order.status);
    setNewPaymentStatus(order.paymentStatus);
    setNewFulfillmentStatus(order.fulfillmentStatus);
    setStatusRemarks('');
    setIsStatusModalOpen(true);
  };

  const handleUpdateStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    try {
      await updateOrderStatus({
        id: selectedOrder.id,
        status: newOrderStatus,
        paymentStatus: newPaymentStatus,
        fulfillmentStatus: newFulfillmentStatus,
        remarks: statusRemarks.trim() || undefined,
      }).unwrap();

      showToast.success(`Order #${selectedOrder.orderNumber} updated successfully`);
      setIsStatusModalOpen(false);
      if (selectedOrder) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                status: newOrderStatus as any,
                paymentStatus: newPaymentStatus as any,
                fulfillmentStatus: newFulfillmentStatus as any,
              }
            : null
        );
      }
    } catch (err: any) {
      showToast.error(err.message || 'Failed to update order status');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-lg flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Confirmed</span>;
      case 'PENDING':
        return <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold rounded-lg flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> Pending</span>;
      case 'PROCESSING':
        return <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold rounded-lg flex items-center gap-1"><Package className="h-3.5 w-3.5" /> Processing</span>;
      case 'SHIPPED':
        return <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold rounded-lg flex items-center gap-1"><Truck className="h-3.5 w-3.5" /> Shipped</span>;
      case 'DELIVERED':
        return <span className="px-2.5 py-1 bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold rounded-lg flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Delivered</span>;
      case 'CANCELLED':
        return <span className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold rounded-lg flex items-center gap-1"><XCircle className="h-3.5 w-3.5" /> Cancelled</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg">{status}</span>;
    }
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-md">Paid</span>;
      case 'PENDING':
        return <span className="px-2.5 py-1 bg-amber-50 text-amber-700 font-bold text-xs rounded-md">Pending</span>;
      case 'FAILED':
        return <span className="px-2.5 py-1 bg-rose-50 text-rose-700 font-bold text-xs rounded-md">Failed</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-700 font-bold text-xs rounded-md">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <ShoppingCart className="h-7 w-7 text-indigo-600" />
            Order Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage, inspect, and update e-commerce customer orders and payment statuses
          </p>
        </div>
        <Button
          onClick={() => refetch()}
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4 text-slate-500" /> Refresh
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Order #, Email, or Phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <Select
          value={statusFilter}
          onChange={(val) => setStatusFilter(val)}
          className="w-40 h-10"
          options={[
            { value: '', label: 'All Order Statuses' },
            { value: 'PENDING', label: 'Pending' },
            { value: 'CONFIRMED', label: 'Confirmed' },
            { value: 'PROCESSING', label: 'Processing' },
            { value: 'SHIPPED', label: 'Shipped' },
            { value: 'DELIVERED', label: 'Delivered' },
            { value: 'CANCELLED', label: 'Cancelled' },
          ]}
        />

        <Select
          value={paymentFilter}
          onChange={(val) => setPaymentFilter(val)}
          className="w-40 h-10"
          options={[
            { value: '', label: 'All Payment Statuses' },
            { value: 'PAID', label: 'Paid' },
            { value: 'PENDING', label: 'Pending' },
            { value: 'FAILED', label: 'Failed' },
          ]}
        />
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 font-semibold">Loading orders...</div>
        ) : orders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-4 px-6">Order Number</th>
                  <th className="py-4 px-6">Customer</th>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Total Amount</th>
                  <th className="py-4 px-6">Payment</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900">{order.orderNumber}</td>
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-800">{order.customerEmail}</div>
                      <div className="text-xs text-slate-400">{order.customerPhone}</div>
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-500 font-medium">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-4 px-6 font-black text-slate-900">
                      ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-6">{getPaymentBadge(order.paymentStatus)}</td>
                    <td className="py-4 px-6">{getStatusBadge(order.status)}</td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          onClick={() => handleOpenDetail(order)}
                          variant="outline"
                          className="h-8 px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 border-slate-200 rounded-lg flex items-center gap-1"
                        >
                          <Eye className="h-3.5 w-3.5 text-slate-500" /> Detail
                        </Button>
                        <Button
                          onClick={() => handleOpenStatusModal(order)}
                          className="h-8 px-2.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-1"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Update
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-slate-400 font-semibold">No orders found matching filters.</div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <AppModal
          open={isDetailModalOpen}
          onOpenChange={setIsDetailModalOpen}
          title={`Order Details - #${selectedOrder.orderNumber}`}
        >
          <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
            {/* Header info */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Amount</span>
                <span className="text-lg font-black text-slate-900">₹{Number(selectedOrder.totalAmount).toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Order Status</span>
                {getStatusBadge(selectedOrder.status)}
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Payment Status</span>
                {getPaymentBadge(selectedOrder.paymentStatus)}
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Order Date</span>
                <span className="text-xs font-semibold text-slate-700">{new Date(selectedOrder.createdAt).toLocaleString()}</span>
              </div>
            </div>

            {/* Items Snapshot */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Order Items (Immutable Snapshot)</h4>
              <div className="space-y-2">
                {selectedOrder.items?.map((item) => (
                  <div key={item.id} className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-sm">
                    <div>
                      <div className="font-bold text-slate-900">{item.productName}</div>
                      {item.variantTitle && <div className="text-xs text-slate-500">Variant: {item.variantTitle}</div>}
                      {item.sku && <div className="text-[10px] text-slate-400 font-mono">SKU: {item.sku}</div>}
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900">₹{Number(item.price).toLocaleString('en-IN')} × {item.quantity}</div>
                      <div className="text-xs font-black text-indigo-600">₹{Number(item.totalAmount).toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Address Snapshot */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Shipping & Billing Address</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedOrder.addresses?.map((addr) => (
                  <div key={addr.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                    <span className="font-bold text-indigo-600 block uppercase tracking-wider text-[10px]">{addr.addressType} ADDRESS</span>
                    <div className="font-bold text-slate-900">{addr.fullName} ({addr.phone})</div>
                    <div className="text-slate-600">{addr.addressLine1} {addr.addressLine2 || ''}</div>
                    <div className="text-slate-600">{addr.city}, {addr.state} - {addr.postalCode}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </AppModal>
      )}

      {/* Status Update Modal */}
      {selectedOrder && (
        <AppModal
          open={isStatusModalOpen}
          onOpenChange={setIsStatusModalOpen}
          title={`Update Order Status - #${selectedOrder.orderNumber}`}
        >
          <form onSubmit={handleUpdateStatusSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Order Status</label>
              <Select
                value={newOrderStatus}
                onChange={(val) => setNewOrderStatus(val)}
                className="w-full h-10"
                options={[
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'CONFIRMED', label: 'Confirmed' },
                  { value: 'PROCESSING', label: 'Processing' },
                  { value: 'SHIPPED', label: 'Shipped' },
                  { value: 'DELIVERED', label: 'Delivered' },
                  { value: 'CANCELLED', label: 'Cancelled' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Payment Status</label>
              <Select
                value={newPaymentStatus}
                onChange={(val) => setNewPaymentStatus(val)}
                className="w-full h-10"
                options={[
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'PAID', label: 'Paid' },
                  { value: 'FAILED', label: 'Failed' },
                  { value: 'REFUNDED', label: 'Refunded' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Fulfillment Status</label>
              <Select
                value={newFulfillmentStatus}
                onChange={(val) => setNewFulfillmentStatus(val)}
                className="w-full h-10"
                options={[
                  { value: 'UNFULFILLED', label: 'Unfulfilled' },
                  { value: 'FULFILLED', label: 'Fulfilled' },
                  { value: 'RETURNED', label: 'Returned' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Remarks / Audit Note</label>
              <input
                type="text"
                placeholder="Enter audit note for status change..."
                value={statusRemarks}
                onChange={(e) => setStatusRemarks(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsStatusModalOpen(false)}
                className="h-10 px-4 text-xs font-bold border-slate-200 rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUpdating}
                className="h-10 px-4 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl"
              >
                {isUpdating ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </AppModal>
      )}
    </div>
  );
}
