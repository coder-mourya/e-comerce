"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useWebsiteContext } from '@/config/WebsiteContext';
import {
  useGetAdminOrderByIdQuery,
  useUpdateOrderStatusMutation,
} from '@/lib/redux/features/website-admin/orders/ordersApi';
import {
  ArrowLeft,
  ShoppingCart,
  CheckCircle2,
  Clock,
  Package,
  Truck,
  XCircle,
  Edit3,
  User,
  MapPin,
  CreditCard,
  FileText,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';
import { Select } from 'antd';
import { showToast } from '@/lib/toast';

export default function WebsiteAdminOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;
  const { activeWebsite } = useWebsiteContext();

  // RTK Query
  const { data: order, isLoading, refetch } = useGetAdminOrderByIdQuery(orderId, {
    skip: !orderId,
  });

  const [updateOrderStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation();

  // Status Update Modal
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [newOrderStatus, setNewOrderStatus] = useState<string>('CONFIRMED');
  const [newPaymentStatus, setNewPaymentStatus] = useState<string>('PAID');
  const [newFulfillmentStatus, setNewFulfillmentStatus] = useState<string>('UNFULFILLED');
  const [statusRemarks, setStatusRemarks] = useState('');

  const handleOpenStatusModal = () => {
    if (!order) return;
    setNewOrderStatus(order.status);
    setNewPaymentStatus(order.paymentStatus);
    setNewFulfillmentStatus(order.fulfillmentStatus);
    setStatusRemarks('');
    setIsStatusModalOpen(true);
  };

  const handleUpdateStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    try {
      await updateOrderStatus({
        id: order.id,
        status: newOrderStatus,
        paymentStatus: newPaymentStatus,
        fulfillmentStatus: newFulfillmentStatus,
        remarks: statusRemarks.trim() || undefined,
      }).unwrap();

      showToast.success(`Order #${order.orderNumber} updated successfully`);
      setIsStatusModalOpen(false);
    } catch (err: any) {
      showToast.error(err.message || 'Failed to update order status');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-lg flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" /> Confirmed</span>;
      case 'PENDING':
        return <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold rounded-lg flex items-center gap-1.5"><Clock className="h-4 w-4" /> Pending</span>;
      case 'PROCESSING':
        return <span className="px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold rounded-lg flex items-center gap-1.5"><Package className="h-4 w-4" /> Processing</span>;
      case 'SHIPPED':
        return <span className="px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold rounded-lg flex items-center gap-1.5"><Truck className="h-4 w-4" /> Shipped</span>;
      case 'DELIVERED':
        return <span className="px-3 py-1 bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold rounded-lg flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" /> Delivered</span>;
      case 'CANCELLED':
        return <span className="px-3 py-1 bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold rounded-lg flex items-center gap-1.5"><XCircle className="h-4 w-4" /> Cancelled</span>;
      default:
        return <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg">{status}</span>;
    }
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return <span className="px-3 py-1 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-lg border border-emerald-200">Paid</span>;
      case 'PENDING':
        return <span className="px-3 py-1 bg-amber-50 text-amber-700 font-bold text-xs rounded-lg border border-amber-200">Pending</span>;
      case 'FAILED':
        return <span className="px-3 py-1 bg-rose-50 text-rose-700 font-bold text-xs rounded-lg border border-rose-200">Failed</span>;
      default:
        return <span className="px-3 py-1 bg-slate-100 text-slate-700 font-bold text-xs rounded-lg">{status}</span>;
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-slate-400 font-semibold max-w-7xl mx-auto">
        Loading order details...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-12 text-center text-slate-400 font-semibold max-w-7xl mx-auto space-y-4">
        <div>Order not found or has been deleted.</div>
        <Link href="/website-admin/orders">
          <Button variant="outline">Back to Orders</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-6">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link href="/website-admin/orders" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Order List
        </Link>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => refetch()}
            variant="outline"
            className="h-10 px-4 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4 text-slate-500" /> Refresh
          </Button>
          <Button
            onClick={handleOpenStatusModal}
            className="h-10 px-4 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center gap-2"
          >
            <Edit3 className="h-4 w-4" /> Update Status
          </Button>
        </div>
      </div>

      {/* Hero Card */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-slate-900">Order #{order.orderNumber}</h1>
            {getStatusBadge(order.status)}
            {getPaymentBadge(order.paymentStatus)}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            Placed on {new Date(order.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        <div className="flex items-center gap-6 border-t md:border-t-0 border-slate-100 pt-4 md:pt-0">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Subtotal</span>
            <span className="text-base font-bold text-slate-700">₹{Number(order.subtotalAmount).toLocaleString('en-IN')}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Shipping & Tax</span>
            <span className="text-base font-bold text-slate-700">₹{(Number(order.shippingAmount) + Number(order.taxAmount)).toLocaleString('en-IN')}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Amount</span>
            <span className="text-2xl font-black text-indigo-600">₹{Number(order.totalAmount).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Items Snapshot & Status History */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items Table */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Package className="h-5 w-5 text-indigo-600" /> Purchased Items Snapshot
            </h3>

            <div className="divide-y divide-slate-100">
              {order.items?.map((item) => (
                <div key={item.id} className="py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {item.product?.images?.[0]?.url ? (
                      <img src={item.product.images[0].url} alt={item.productName} className="h-12 w-12 object-cover rounded-xl border border-slate-200" />
                    ) : (
                      <div className="h-12 w-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                        <Package className="h-6 w-6" />
                      </div>
                    )}
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{item.productName}</h4>
                      {item.variantTitle && <p className="text-xs text-slate-500 font-medium">Variant: {item.variantTitle}</p>}
                      {item.sku && <p className="text-[10px] font-mono text-slate-400">SKU: {item.sku}</p>}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900">₹{Number(item.price).toLocaleString('en-IN')} × {item.quantity}</div>
                    <div className="text-sm font-black text-indigo-600">₹{Number(item.totalAmount).toLocaleString('en-IN')}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Calculations Summary */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2 text-xs font-semibold text-slate-600">
              <div className="flex justify-between">
                <span>Items Subtotal:</span>
                <span className="font-bold text-slate-900">₹{Number(order.subtotalAmount).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span>GST Tax (18% Est):</span>
                <span className="font-bold text-slate-900">₹{Number(order.taxAmount).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping Charge:</span>
                <span className="font-bold text-slate-900">₹{Number(order.shippingAmount).toLocaleString('en-IN')}</span>
              </div>
              {Number(order.discountAmount) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount Applied:</span>
                  <span className="font-bold">-₹{Number(order.discountAmount).toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>Net Total Payable:</span>
                <span className="text-indigo-600">₹{Number(order.totalAmount).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Status Timeline History */}
          {order.statusHistory && order.statusHistory.length > 0 && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-600" /> Order Status Audit Timeline
              </h3>

              <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {order.statusHistory.map((hist, idx) => (
                  <div key={hist.id} className="relative">
                    <div className="absolute -left-6 top-1.5 h-3 w-3 rounded-full bg-indigo-600 border-2 border-white ring-2 ring-indigo-100" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs uppercase tracking-wider">{hist.toStatus}</span>
                        <span className="text-[10px] text-slate-400 font-medium">{new Date(hist.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{hist.remarks || 'Status changed'}</p>
                      <span className="text-[10px] text-slate-400 font-semibold">By: {hist.changedByRole}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Customer Info, Addresses & Payment Details */}
        <div className="space-y-6">
          {/* Customer Details */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <User className="h-5 w-5 text-indigo-600" /> Customer Information
            </h3>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px]">Email Address</span>
                <span className="font-bold text-slate-900">{order.customerEmail}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px]">Mobile Phone</span>
                <span className="font-bold text-slate-900">{order.customerPhone}</span>
              </div>
              {order.customer && (
                <div>
                  <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px]">Customer Name</span>
                  <span className="font-bold text-slate-900">{order.customer.firstName} {order.customer.lastName || ''}</span>
                </div>
              )}
            </div>
          </div>

          {/* Addresses */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-indigo-600" /> Addresses Snapshot
            </h3>

            {order.addresses?.map((addr) => (
              <div key={addr.id} className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-1">
                <span className="font-bold text-indigo-600 block uppercase tracking-wider text-[10px]">{addr.addressType} ADDRESS</span>
                <div className="font-bold text-slate-900">{addr.fullName}</div>
                <div className="text-slate-600">{addr.phone}</div>
                <div className="text-slate-600">{addr.addressLine1} {addr.addressLine2 || ''}</div>
                <div className="text-slate-600">{addr.city}, {addr.state} - {addr.postalCode}</div>
                <div className="text-slate-500 font-medium">{addr.country}</div>
              </div>
            ))}
          </div>

          {/* Payment Details */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-indigo-600" /> Payment Audit Logs
            </h3>

            {order.payments && order.payments.length > 0 ? (
              order.payments.map((pay) => (
                <div key={pay.id} className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 uppercase">{pay.paymentMethod}</span>
                    {getPaymentBadge(pay.status)}
                  </div>
                  {pay.gatewayOrderId && <div className="text-[10px] font-mono text-slate-500">Gateway Order: {pay.gatewayOrderId}</div>}
                  {pay.gatewayPaymentId && <div className="text-[10px] font-mono text-slate-500">Payment ID: {pay.gatewayPaymentId}</div>}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 font-medium">No payment record generated yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Status Update Modal */}
      <AppModal
        open={isStatusModalOpen}
        onOpenChange={setIsStatusModalOpen}
        title={`Update Order Status - #${order.orderNumber}`}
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
    </div>
  );
}
