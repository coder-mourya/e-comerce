"use client";

import React, { useState } from 'react';
import { useWebsiteContext } from '@/config/WebsiteContext';
import {
  useGetAdminWalletsQuery,
  useAdjustWalletBalanceMutation,
  useToggleWalletBlockStatusMutation,
  WebsiteWalletRecord,
} from '@/lib/redux/features/website-admin/wallets/walletsApi';
import {
  Wallet,
  Search,
  CheckCircle2,
  Lock,
  Unlock,
  RefreshCw,
  DollarSign,
  PlusCircle,
  MinusCircle,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';
import { Select } from 'antd';
import { showToast } from '@/lib/toast';

export default function WebsiteAdminWalletsPage() {
  const { activeWebsite } = useWebsiteContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [blockedFilter, setBlockedFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  // Modals state
  const [selectedWallet, setSelectedWallet] = useState<WebsiteWalletRecord | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);

  // Adjustment form state
  const [adjustType, setAdjustType] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [adjustAmount, setAdjustAmount] = useState<string>('');
  const [adjustReason, setAdjustReason] = useState<string>('');

  // Block form state
  const [blockReason, setBlockReason] = useState<string>('');

  // RTK Query
  const { data: walletsData, isLoading, refetch } = useGetAdminWalletsQuery(
    {
      websiteId: activeWebsite?.id || '',
      search: searchTerm || undefined,
      isBlocked: blockedFilter || undefined,
      page,
      limit: 15,
    },
    { skip: !activeWebsite }
  );

  const [adjustWalletBalance, { isLoading: isAdjusting }] = useAdjustWalletBalanceMutation();
  const [toggleWalletBlock, { isLoading: isTogglingBlock }] = useToggleWalletBlockStatusMutation();

  const wallets = walletsData?.wallets || [];
  const summary = walletsData?.summary || {
    totalBalance: 0,
    totalWallets: 0,
    blockedWallets: 0,
    activeWallets: 0,
  };
  const pagination = walletsData?.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 };

  const handleOpenAdjust = (wallet: WebsiteWalletRecord) => {
    setSelectedWallet(wallet);
    setAdjustType('CREDIT');
    setAdjustAmount('');
    setAdjustReason('');
    setIsAdjustModalOpen(true);
  };

  const handleOpenBlock = (wallet: WebsiteWalletRecord) => {
    setSelectedWallet(wallet);
    setBlockReason(wallet.blockedReason || '');
    setIsBlockModalOpen(true);
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWallet || !activeWebsite) return;

    const amountNum = parseFloat(adjustAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showToast.error('Please enter a valid amount greater than 0');
      return;
    }

    if (!adjustReason.trim()) {
      showToast.error('Reason is required for manual balance adjustment');
      return;
    }

    try {
      await adjustWalletBalance({
        websiteId: activeWebsite.id,
        customerId: selectedWallet.customerId,
        amount: amountNum,
        type: adjustType,
        reason: adjustReason.trim(),
      }).unwrap();

      showToast.success(`Wallet balance ${adjustType === 'CREDIT' ? 'credited' : 'debited'} successfully`);
      setIsAdjustModalOpen(false);
      setSelectedWallet(null);
    } catch (err: any) {
      showToast.error(err.data?.error?.message || err.message || 'Failed to adjust balance');
    }
  };

  const handleBlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWallet || !activeWebsite) return;

    const targetBlockedState = !selectedWallet.isBlocked;
    try {
      await toggleWalletBlock({
        websiteId: activeWebsite.id,
        customerId: selectedWallet.customerId,
        isBlocked: targetBlockedState,
        reason: targetBlockedState ? blockReason.trim() : undefined,
      }).unwrap();

      showToast.success(`Wallet ${targetBlockedState ? 'blocked' : 'unblocked'} successfully`);
      setIsBlockModalOpen(false);
      setSelectedWallet(null);
    } catch (err: any) {
      showToast.error(err.data?.error?.message || err.message || 'Failed to update wallet block status');
    }
  };

  if (!activeWebsite) {
    return (
      <div className="p-8 text-center text-slate-500 font-medium">
        Please select a website from the header to view customer wallets.
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <Wallet className="w-7 h-7 text-indigo-600" />
            Customer Wallet & Transaction Ledger
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage customer digital wallet balances, manual credits/debits, and blockage controls for <strong className="text-slate-800">{activeWebsite.name}</strong>.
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
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Customer Balance</span>
            <div className="p-2 bg-indigo-50 rounded-xl">
              <DollarSign className="w-5 h-5 text-indigo-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            ₹{summary.totalBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-slate-400 mt-1">Aggregate liability across all wallets</p>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Wallets</span>
            <div className="p-2 bg-blue-50 rounded-xl">
              <Wallet className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-blue-600">
            {summary.totalWallets}
          </div>
          <p className="text-xs text-slate-400 mt-1">Customer wallet accounts</p>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Wallets</span>
            <div className="p-2 bg-emerald-50 rounded-xl">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600">
            {summary.activeWallets}
          </div>
          <p className="text-xs text-slate-400 mt-1">Status: Unblocked & ready</p>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Blocked Wallets</span>
            <div className="p-2 bg-rose-50 rounded-xl">
              <Lock className="w-5 h-5 text-rose-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600">
            {summary.blockedWallets}
          </div>
          <p className="text-xs text-slate-400 mt-1">Status: Restricted by admin</p>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search customer name, email, or phone..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800 placeholder-slate-400"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 font-semibold hidden sm:inline">Block Status:</span>
          <Select
            value={blockedFilter}
            onChange={(val) => {
              setBlockedFilter(val);
              setPage(1);
            }}
            className="w-44 h-10"
            options={[
              { value: '', label: 'All Wallets' },
              { value: 'false', label: 'Active (Unblocked)' },
              { value: 'true', label: 'Blocked' },
            ]}
          />
        </div>
      </div>

      {/* Wallets Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
            Loading wallet records...
          </div>
        ) : wallets.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-medium">
            No customer wallets found matching query.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Customer Name</th>
                  <th className="py-3.5 px-4">Email & Phone</th>
                  <th className="py-3.5 px-4">Current Balance</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Transactions</th>
                  <th className="py-3.5 px-4">Last Updated</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {wallets.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {w.customer ? `${w.customer.firstName} ${w.customer.lastName || ''}` : 'Unknown Customer'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <div>{w.customer?.email || 'N/A'}</div>
                      <div className="text-slate-400">{w.customer?.phone || 'N/A'}</div>
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-emerald-600 text-base">
                      ₹{Number(w.balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4">
                      {w.isBlocked ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <Lock className="w-3.5 h-3.5 mr-1" /> BLOCKED
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-slate-600">
                      {w._count?.transactions || 0} events
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {new Date(w.updatedAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenAdjust(w)}
                        className="text-indigo-600 hover:bg-indigo-50 border-indigo-200 font-bold text-xs"
                      >
                        Adjust Balance
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenBlock(w)}
                        className={w.isBlocked ? "text-emerald-600 border-emerald-200 hover:bg-emerald-50 font-bold text-xs" : "text-rose-600 border-rose-200 hover:bg-rose-50 font-bold text-xs"}
                      >
                        {w.isBlocked ? <Unlock className="w-3.5 h-3.5 mr-1" /> : <Lock className="w-3.5 h-3.5 mr-1" />}
                        {w.isBlocked ? 'Unblock' : 'Block'}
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
              Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} total customer wallets)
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

      {/* Manual Balance Adjustment Modal */}
      <AppModal
        open={isAdjustModalOpen}
        onOpenChange={(open) => {
          setIsAdjustModalOpen(open);
          if (!open) setSelectedWallet(null);
        }}
        title="Manual Wallet Balance Adjustment"
        className="sm:max-w-md bg-white border border-slate-200 shadow-xl rounded-2xl"
      >
        {selectedWallet && (
          <form onSubmit={handleAdjustSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-400 font-medium">Customer</div>
              <strong className="text-slate-900 text-sm">
                {selectedWallet.customer?.firstName} {selectedWallet.customer?.lastName || ''}
              </strong>
              <div className="text-slate-500 mt-1">Current Balance: <strong className="text-emerald-600">₹{selectedWallet.balance}</strong></div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Adjustment Type</label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={adjustType === 'CREDIT' ? 'default' : 'outline'}
                  onClick={() => setAdjustType('CREDIT')}
                  className={adjustType === 'CREDIT' ? 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold' : ''}
                >
                  <PlusCircle className="w-4 h-4 mr-1" /> Credit Funds
                </Button>
                <Button
                  type="button"
                  variant={adjustType === 'DEBIT' ? 'default' : 'outline'}
                  onClick={() => setAdjustType('DEBIT')}
                  className={adjustType === 'DEBIT' ? 'bg-rose-600 hover:bg-rose-700 text-white font-bold' : ''}
                >
                  <MinusCircle className="w-4 h-4 mr-1" /> Debit Funds
                </Button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="Enter amount..."
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                required
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Mandatory Audit Reason</label>
              <textarea
                rows={3}
                placeholder="Explain why balance is being adjusted..."
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                required
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsAdjustModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isAdjusting} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                {isAdjusting ? 'Processing...' : 'Confirm Adjustment'}
              </Button>
            </div>
          </form>
        )}
      </AppModal>

      {/* Block / Unblock Modal */}
      <AppModal
        open={isBlockModalOpen}
        onOpenChange={(open) => {
          setIsBlockModalOpen(open);
          if (!open) setSelectedWallet(null);
        }}
        title={selectedWallet?.isBlocked ? 'Unblock Customer Wallet' : 'Block Customer Wallet'}
        className="sm:max-w-md bg-white border border-slate-200 shadow-xl rounded-2xl"
      >
        {selectedWallet && (
          <form onSubmit={handleBlockSubmit} className="space-y-4 text-xs">
            <div className="flex items-start gap-3 p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong>{selectedWallet.isBlocked ? 'Unblocking Wallet' : 'Restricting Wallet Usage'}</strong>
                <p className="mt-0.5 text-xs text-amber-800">
                  {selectedWallet.isBlocked
                    ? 'Unblocking will allow the customer to use their wallet balance during checkout and perform top-ups.'
                    : 'Blocking will prevent the customer from spending wallet funds or adding top-up balance until unblocked.'}
                </p>
              </div>
            </div>

            {!selectedWallet.isBlocked && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">Blockage Reason</label>
                <textarea
                  rows={3}
                  placeholder="Enter reason for blocking wallet access..."
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsBlockModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isTogglingBlock}
                className={selectedWallet.isBlocked ? "bg-emerald-600 hover:bg-emerald-700 text-white font-bold" : "bg-rose-600 hover:bg-rose-700 text-white font-bold"}
              >
                {isTogglingBlock
                  ? 'Updating...'
                  : selectedWallet.isBlocked
                  ? 'Confirm Unblock'
                  : 'Confirm Block'}
              </Button>
            </div>
          </form>
        )}
      </AppModal>
    </div>
  );
}
