"use client";

import React, { useState } from 'react';
import { useWebsiteContext } from '@/config/WebsiteContext';
import {
  useGetWebsiteCustomersQuery,
  useGetWebsiteCustomerByIdQuery,
  useUpdateWebsiteCustomerStatusMutation,
  WebsiteCustomerItem,
} from '@/lib/redux/features/website-admin/customers/customersApi';
import {
  Users,
  UserCheck,
  UserX,
  Search,
  SlidersHorizontal,
  MapPin,
  ShoppingBag,
  RefreshCw,
  Eye,
  ShieldAlert,
  ShieldCheck,
  Mail,
  Phone,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';
import { Input } from '@/components/ui/input';
import { showToast } from '@/lib/toast';

export default function CustomersPage() {
  const { activeWebsite } = useWebsiteContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  // RTK Query hooks
  const { data: customerData, isLoading, refetch } = useGetWebsiteCustomersQuery(
    {
      websiteId: activeWebsite?.id,
      search: searchTerm || undefined,
      status: statusFilter !== 'ALL' ? statusFilter : undefined,
      page,
      limit: 15,
    },
    { skip: !activeWebsite }
  );

  const [updateStatus, { isLoading: isUpdatingStatus }] = useUpdateWebsiteCustomerStatusMutation();

  // Customer Detail Modal state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const { data: customerDetail, isLoading: detailLoading } = useGetWebsiteCustomerByIdQuery(
    selectedCustomerId!,
    { skip: !selectedCustomerId }
  );

  // Status Change Confirmation Modal
  const [statusModal, setStatusModal] = useState<{
    open: boolean;
    customer: WebsiteCustomerItem | null;
    nextStatus: 'ACTIVE' | 'SUSPENDED';
  }>({
    open: false,
    customer: null,
    nextStatus: 'SUSPENDED',
  });

  const handleStatusChangeSubmit = async () => {
    if (!statusModal.customer) return;

    try {
      await updateStatus({
        customerId: statusModal.customer.id,
        status: statusModal.nextStatus,
      }).unwrap();

      showToast.success(
        `Customer account ${statusModal.nextStatus === 'SUSPENDED' ? 'suspended' : 'unblocked'} successfully`
      );
      setStatusModal({ open: false, customer: null, nextStatus: 'SUSPENDED' });
    } catch (err: any) {
      showToast.error(err?.data?.error?.message || err?.message || 'Failed to update customer status');
    }
  };

  const items = customerData?.items || [];
  const meta = customerData?.meta || { total: 0, page: 1, limit: 15, totalPages: 1 };

  const activeCount = items.filter((c) => c.status === 'ACTIVE').length;
  const blockedCount = items.filter((c) => c.status === 'SUSPENDED' || (c.status as string) === 'BLOCKED').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="h-6 w-6 text-indigo-600" />
            Registered Customer Directory
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage customer accounts, inspect saved shipping/billing address books, and control account status.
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
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Registered</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{meta.total}</p>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <Users className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Customers</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{activeCount}</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <UserCheck className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Blocked Accounts</p>
            <p className="text-2xl font-black text-rose-600 mt-1">{blockedCount}</p>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
            <UserX className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search customer name, email, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 text-xs rounded-xl h-10 border-slate-200 bg-slate-50/50"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {['ALL', 'ACTIVE', 'BLOCKED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  statusFilter === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-xs font-medium">Loading customer accounts...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Users className="h-10 w-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No customers found</p>
            <p className="text-xs text-slate-400">Try adjusting your search query or status filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-4 pl-6">Customer Name</th>
                  <th className="p-4">Email Address</th>
                  <th className="p-4">Phone Number</th>
                  <th className="p-4">Saved Addresses</th>
                  <th className="p-4">Total Orders</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {items.map((cust) => {
                  const fullName = `${cust.firstName} ${cust.lastName || ''}`.trim();
                  const initials = `${cust.firstName?.[0] || ''}${cust.lastName?.[0] || ''}`.toUpperCase() || 'C';

                  return (
                    <tr key={cust.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 pl-6 flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-indigo-100 text-indigo-700 font-extrabold flex items-center justify-center text-xs flex-shrink-0">
                          {initials}
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900">{fullName}</p>
                          <p className="text-[10px] text-slate-400">
                            Joined {new Date(cust.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </td>

                      <td className="p-4 text-slate-700 font-semibold">{cust.email}</td>

                      <td className="p-4 text-slate-600">{cust.phone || 'N/A'}</td>

                      <td className="p-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 font-bold text-slate-700 text-[11px]">
                          <MapPin className="h-3 w-3 text-slate-500" />
                          {cust._count?.addresses || 0} saved
                        </span>
                      </td>

                      <td className="p-4 font-bold text-slate-900">
                        {cust._count?.orders || 0} orders
                      </td>

                      <td className="p-4">
                        {cust.status === 'SUSPENDED' || (cust.status as string) === 'BLOCKED' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-700 border border-rose-200">
                            Suspended
                          </span>
                        ) : cust.status === 'INACTIVE' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-600 border border-slate-200">
                            Inactive
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-700 border border-emerald-200">
                            Active
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            onClick={() => setSelectedCustomerId(cust.id)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-[11px] h-8 px-3 gap-1 shadow-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Profile
                          </Button>

                          {cust.status === 'SUSPENDED' || (cust.status as string) === 'BLOCKED' ? (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setStatusModal({ open: true, customer: cust, nextStatus: 'ACTIVE' })}
                              className="rounded-xl text-[11px] h-8 px-2.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              title="Unblock Customer Account"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setStatusModal({ open: true, customer: cust, nextStatus: 'SUSPENDED' })}
                              className="rounded-xl text-[11px] h-8 px-2.5 border-rose-200 text-rose-600 hover:bg-rose-50"
                              title="Suspend Customer Account"
                            >
                              <ShieldAlert className="h-3.5 w-3.5" />
                            </Button>
                          )}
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
              Page {meta.page} of {meta.totalPages} ({meta.total} customers)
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

      {/* Customer Detail & Address Book Modal */}
      <AppModal
        open={Boolean(selectedCustomerId)}
        onOpenChange={(open) => {
          if (!open) setSelectedCustomerId(null);
        }}
        title={`Customer Profile — ${customerDetail ? `${customerDetail.firstName} ${customerDetail.lastName || ''}` : ''}`}
      >
        <div className="space-y-5 pt-1">
          {detailLoading || !customerDetail ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading customer account details...</div>
          ) : (
            <>
              {/* Profile Card */}
              <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-2xl bg-indigo-600 text-white font-extrabold flex items-center justify-center text-sm">
                      {customerDetail.firstName[0]}
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-900 text-sm">
                        {customerDetail.firstName} {customerDetail.lastName || ''}
                      </p>
                      <p className="text-[11px] text-indigo-700 font-semibold">{customerDetail.email}</p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                    customerDetail.status === 'SUSPENDED' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {customerDetail.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-indigo-100/80 font-medium text-slate-700">
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-indigo-500" />
                    <span>{customerDetail.phone || 'No phone number'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Joined {new Date(customerDetail.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Address Book Section */}
              <div className="space-y-3">
                <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-indigo-600" />
                  Saved Address Book ({customerDetail.addresses?.length || 0})
                </h3>

                {customerDetail.addresses?.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-400">
                    No saved addresses in address book.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {customerDetail.addresses?.map((addr) => (
                      <div key={addr.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-900">{addr.fullName}</span>
                          <div className="flex gap-1.5">
                            {addr.isDefault && (
                              <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white font-extrabold text-[9px]">
                                Default Address
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 font-bold text-[9px]">
                              {addr.addressType}
                            </span>
                          </div>
                        </div>
                        <p className="text-slate-600 font-medium">
                          {addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                        </p>
                        <p className="text-slate-500">
                          {addr.city}, {addr.state} - <span className="font-mono font-bold text-slate-800">{addr.postalCode}</span> ({addr.country})
                        </p>
                        <p className="text-slate-400 text-[10px]">Phone: {addr.phone}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Orders Section */}
              <div className="space-y-3">
                <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <ShoppingBag className="h-4 w-4 text-indigo-600" />
                  Recent Order History ({customerDetail.orders?.length || 0})
                </h3>

                {customerDetail.orders?.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-400">
                    No past orders placed yet.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {customerDetail.orders?.map((ord) => (
                      <div key={ord.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs font-medium">
                        <div>
                          <p className="font-extrabold text-slate-900">#{ord.orderNumber}</p>
                          <p className="text-[10px] text-slate-400">{new Date(ord.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-extrabold text-slate-900">₹ {Number(ord.totalAmount).toLocaleString()}</p>
                          <span className="text-[10px] font-bold text-indigo-600">{ord.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedCustomerId(null)}
              className="rounded-xl text-xs"
            >
              Close
            </Button>
          </div>
        </div>
      </AppModal>

      {/* Account Status Toggle Confirmation Modal */}
      <AppModal
        open={statusModal.open}
        onOpenChange={(open) => {
          if (!open) setStatusModal({ open: false, customer: null, nextStatus: 'SUSPENDED' });
        }}
        title={`${statusModal.nextStatus === 'SUSPENDED' ? 'Suspend' : 'Unblock'} Customer Account`}
      >
        <div className="space-y-4 pt-2">
          <p className="text-xs text-slate-600">
            Are you sure you want to change the status of customer{' '}
            <strong className="text-slate-900">
              {statusModal.customer?.firstName} {statusModal.customer?.lastName || ''} ({statusModal.customer?.email})
            </strong>{' '}
            to <strong className="uppercase text-indigo-600">{statusModal.nextStatus}</strong>?
          </p>

          {statusModal.nextStatus === 'SUSPENDED' && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
              Warning: Suspending this customer will prevent them from logging in, adding items to cart, or placing new orders on the storefront.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStatusModal({ open: false, customer: null, nextStatus: 'SUSPENDED' })}
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isUpdatingStatus}
              onClick={handleStatusChangeSubmit}
              className={`rounded-xl text-xs font-bold text-white ${
                statusModal.nextStatus === 'SUSPENDED'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {isUpdatingStatus ? 'Updating...' : `Confirm ${statusModal.nextStatus}`}
            </Button>
          </div>
        </div>
      </AppModal>
    </div>
  );
}
