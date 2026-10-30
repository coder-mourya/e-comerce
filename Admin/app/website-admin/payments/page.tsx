"use client";

import React, { useState } from 'react';
import { useWebsiteContext } from '@/config/WebsiteContext';
import {
  useGetAdminPaymentsQuery,
  useGetAdminPaymentByIdQuery,
  WebsitePaymentTransaction,
} from '@/lib/redux/features/website-admin/payments/paymentsApi';
import {
  CreditCard,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Eye,
  DollarSign,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';
import { Select } from 'antd';

export default function WebsiteAdminPaymentsPage() {
  const { activeWebsite } = useWebsiteContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  // Detail / Audit Log Modal
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Raw Json Modal
  const [selectedTransaction, setSelectedTransaction] = useState<WebsitePaymentTransaction | null>(null);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);

  // RTK Query for payments list
  const { data: paymentsData, isLoading, refetch } = useGetAdminPaymentsQuery(
    {
      websiteId: activeWebsite?.id || '',
      search: searchTerm || undefined,
      status: statusFilter || undefined,
      page,
      limit: 15,
    },
    { skip: !activeWebsite }
  );

  // RTK Query for selected payment details & audit ledger
  const { data: singlePaymentData, isLoading: isLoadingSingle } = useGetAdminPaymentByIdQuery(
    { id: selectedPaymentId || '', websiteId: activeWebsite?.id || '' },
    { skip: !selectedPaymentId || !activeWebsite }
  );

  const payments = paymentsData?.payments || [];
  const summary = paymentsData?.summary || {
    totalRevenue: 0,
    paidCount: 0,
    failedCount: 0,
    pendingCount: 0,
  };
  const pagination = paymentsData?.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 };

  const handleOpenAuditModal = (paymentId: string) => {
    setSelectedPaymentId(paymentId);
    setIsDetailModalOpen(true);
  };

  const handleOpenJsonModal = (tx: WebsitePaymentTransaction) => {
    setSelectedTransaction(tx);
    setIsJsonModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> PAID
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 mr-1" /> FAILED
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5 mr-1" /> PENDING
          </span>
        );
      case 'REFUNDED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <RefreshCw className="w-3.5 h-3.5 mr-1" /> REFUNDED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  if (!activeWebsite) {
    return (
      <div className="p-8 text-center text-slate-500">
        Please select a website from the header to view payment transactions.
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <CreditCard className="w-7 h-7 text-indigo-600" />
            Payment Gateway & Audit Ledger
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track customer payments, transaction logs, and Razorpay webhook audit trails for <strong className="text-slate-800">{activeWebsite.name}</strong>.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="h-10 px-4 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs flex items-center gap-2 self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4 text-slate-500" /> Refresh
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Processed</span>
            <div className="p-2 bg-indigo-50 rounded-xl">
              <DollarSign className="w-5 h-5 text-indigo-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            ₹{summary.totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-slate-400 mt-1">Successful transactions total</p>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Successful Payments</span>
            <div className="p-2 bg-emerald-50 rounded-xl">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600">
            {summary.paidCount}
          </div>
          <p className="text-xs text-slate-400 mt-1">Status: PAID</p>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Failed Transactions</span>
            <div className="p-2 bg-rose-50 rounded-xl">
              <XCircle className="w-5 h-5 text-rose-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600">
            {summary.failedCount}
          </div>
          <p className="text-xs text-slate-400 mt-1">Status: FAILED</p>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pending Attempts</span>
            <div className="p-2 bg-amber-50 rounded-xl">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-600">
            {summary.pendingCount}
          </div>
          <p className="text-xs text-slate-400 mt-1">Status: PENDING</p>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Payment ID, Order #, Gateway ID, or Customer..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800 placeholder-slate-400"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 font-semibold hidden sm:inline">Filter Status:</span>
          <Select
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            className="w-44 h-10"
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'PAID', label: 'PAID' },
              { value: 'PENDING', label: 'PENDING' },
              { value: 'FAILED', label: 'FAILED' },
              { value: 'REFUNDED', label: 'REFUNDED' },
            ]}
          />
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
            Loading payment records...
          </div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-medium">
            No payment records found matching your query.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Order #</th>
                  <th className="py-3.5 px-4">Method & Gateway</th>
                  <th className="py-3.5 px-4">Customer Email</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Gateway Order / Payment ID</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Audit Trail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-indigo-600">
                      {p.order?.orderNumber || 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {p.paymentMethod}
                      {p.gatewayName && (
                        <span className="ml-1 text-xs text-slate-400 font-normal">
                          ({p.gatewayName})
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {p.order?.customerEmail || 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      ₹{p.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4">{getStatusBadge(p.status)}</td>
                    <td className="py-3.5 px-4 text-xs font-mono text-slate-600">
                      <div><strong className="text-slate-400">Ord:</strong> {p.gatewayOrderId || 'N/A'}</div>
                      <div><strong className="text-slate-400">Pay:</strong> {p.gatewayPaymentId || 'N/A'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {new Date(p.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenAuditModal(p.id)}
                        className="text-indigo-600 hover:bg-indigo-50 font-bold text-xs"
                      >
                        <Eye className="w-4 h-4 mr-1" /> View Logs
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-100 bg-slate-50/50">
            <div className="text-xs text-slate-500">
              Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} total payments)
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="rounded-lg text-xs font-semibold"
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="rounded-lg text-xs font-semibold"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Audit Log Modal */}
      <AppModal
        open={isDetailModalOpen}
        onOpenChange={(open) => {
          setIsDetailModalOpen(open);
          if (!open) setSelectedPaymentId(null);
        }}
        title="Payment Audit Trail & Transaction Ledger"
        className="sm:max-w-2xl bg-white border border-slate-200 shadow-xl rounded-2xl"
      >
        {isLoadingSingle || !singlePaymentData ? (
          <div className="p-8 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
            Fetching complete audit log...
          </div>
        ) : (() => {
          const payment = (singlePaymentData as any)?.payment || singlePaymentData;
          return (
            <div className="space-y-5">
              {/* Payment Summary Banner */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium">Order Number</span>
                  <strong className="text-sm font-bold text-slate-800">
                    {payment?.order?.orderNumber || 'N/A'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Amount & Currency</span>
                  <strong className="text-sm font-bold text-emerald-600">
                    ₹{payment?.amount} {payment?.currency}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Gateway Order ID</span>
                  <span className="font-mono text-slate-700">
                    {payment?.gatewayOrderId || 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Gateway Payment ID</span>
                  <span className="font-mono text-slate-700">
                    {payment?.gatewayPaymentId || 'N/A'}
                  </span>
                </div>
              </div>

              {/* Transactions Timeline / Audit Table */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Transaction History ({payment?.transactions?.length || 0} events)
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Event Type</th>
                        <th className="p-2.5">Amount</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5">Timestamp</th>
                        <th className="p-2.5 text-right">Payload</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(payment?.transactions || []).map((tx: any) => (
                        <tr key={tx.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono font-semibold text-slate-800">
                            {tx.transactionType}
                          </td>
                          <td className="p-2.5 font-bold text-slate-900">
                            ₹{tx.amount}
                          </td>
                          <td className="p-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tx.status === 'PAID' || tx.status === 'SUCCESS'
                                ? 'bg-emerald-100 text-emerald-800'
                                : tx.status === 'FAILED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {tx.status}
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-500">
                            {new Date(tx.createdAt).toLocaleString()}
                          </td>
                          <td className="p-2.5 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenJsonModal(tx)}
                              className="text-[10px] h-7 px-2 font-semibold"
                            >
                              <FileText className="w-3 h-3 mr-1" /> Raw JSON
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()}
      </AppModal>

      {/* Raw JSON Audit Modal */}
      <AppModal
        open={isJsonModalOpen}
        onOpenChange={(open) => {
          setIsJsonModalOpen(open);
          if (!open) setSelectedTransaction(null);
        }}
        title="Raw Transaction Event Payload"
        className="sm:max-w-xl bg-white border border-slate-200 shadow-xl rounded-2xl"
      >
        {selectedTransaction && (
          <div className="space-y-3">
            <div className="text-xs text-slate-500">
              <strong>Event:</strong> {selectedTransaction.transactionType} | <strong>ID:</strong> {selectedTransaction.id}
            </div>
            <pre className="p-4 bg-slate-900 text-emerald-400 rounded-xl text-xs font-mono overflow-x-auto max-h-96">
              {JSON.stringify(selectedTransaction.payload || {}, null, 2)}
            </pre>
          </div>
        )}
      </AppModal>
    </div>
  );
}
