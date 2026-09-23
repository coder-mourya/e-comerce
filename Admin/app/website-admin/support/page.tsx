"use client";

import React, { useState } from 'react';
import { useWebsiteContext } from '@/config/WebsiteContext';
import {
  useGetAdminInquiriesQuery,
  useSendAdminEmailReplyMutation,
  WebsiteSupportTicketRecord,
} from '@/lib/redux/features/website-admin/support/supportApi';
import {
  MessageSquare,
  Search,
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
  Mail,
  User,
  Phone,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';
import { Select } from 'antd';
import { showToast } from '@/lib/toast';

export default function WebsiteAdminSupportPage() {
  const { activeWebsite } = useWebsiteContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  // Modal State
  const [selectedTicket, setSelectedTicket] = useState<WebsiteSupportTicketRecord | null>(null);
  const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);

  // Reply Form State
  const [replyMessage, setReplyMessage] = useState('');
  const [updateStatus, setUpdateStatus] = useState<'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'>('RESOLVED');

  // RTK Query
  const { data: inquiriesData, isLoading, refetch } = useGetAdminInquiriesQuery(
    {
      websiteId: activeWebsite?.id || '',
      search: searchTerm || undefined,
      status: statusFilter || undefined,
      page,
      limit: 15,
    },
    { skip: !activeWebsite }
  );

  const [sendEmailReply, { isLoading: isSending }] = useSendAdminEmailReplyMutation();

  const tickets = inquiriesData?.tickets || [];
  const summary = inquiriesData?.summary || {
    totalTickets: 0,
    openTickets: 0,
    inProgressTickets: 0,
    resolvedTickets: 0,
  };
  const pagination = inquiriesData?.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 };

  const handleOpenReplyModal = (ticket: WebsiteSupportTicketRecord) => {
    setSelectedTicket(ticket);
    setReplyMessage('');
    setUpdateStatus('RESOLVED');
    setIsReplyModalOpen(true);
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;

    if (!replyMessage.trim()) {
      showToast.error('Please type a reply message before sending');
      return;
    }

    try {
      const res = await sendEmailReply({
        ticketId: selectedTicket.id,
        replyMessage: replyMessage.trim(),
        updateStatus,
      }).unwrap();

      if (res.emailSent) {
        showToast.success(`Email reply delivered successfully to ${selectedTicket.customer.email}`);
      } else {
        showToast.success('Reply saved and status updated successfully');
      }

      setIsReplyModalOpen(false);
      setSelectedTicket(null);
    } catch (err: any) {
      showToast.error(err.data?.error?.message || err.message || 'Failed to send email reply');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertCircle className="w-3.5 h-3.5 mr-1" /> OPEN
          </span>
        );
      case 'IN_PROGRESS':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3.5 h-3.5 mr-1" /> IN PROGRESS
          </span>
        );
      case 'RESOLVED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> RESOLVED
          </span>
        );
      case 'CLOSED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
            CLOSED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  if (!activeWebsite) {
    return (
      <div className="p-8 text-center text-slate-500 font-medium">
        Please select a website from the header to view customer support inquiries.
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <MessageSquare className="w-7 h-7 text-indigo-600" />
            Customer Support Inquiries & Email Reply Desk
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review customer queries, view full inquiry history, and reply directly via email for <strong className="text-slate-800">{activeWebsite.name}</strong>.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="h-10 px-4 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs flex items-center gap-2 self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4 text-slate-500" /> Refresh Inbox
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Inquiries</span>
            <div className="p-2 bg-indigo-50 rounded-xl">
              <MessageSquare className="w-5 h-5 text-indigo-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {summary.totalTickets}
          </div>
          <p className="text-xs text-slate-400 mt-1">All customer support requests</p>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Open Inquiries</span>
            <div className="p-2 bg-amber-50 rounded-xl">
              <AlertCircle className="w-5 h-5 text-amber-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-600">
            {summary.openTickets}
          </div>
          <p className="text-xs text-slate-400 mt-1">Awaiting admin reply</p>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">In Progress</span>
            <div className="p-2 bg-blue-50 rounded-xl">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-blue-600">
            {summary.inProgressTickets}
          </div>
          <p className="text-xs text-slate-400 mt-1">Under review by team</p>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Resolved Inquiries</span>
            <div className="p-2 bg-emerald-50 rounded-xl">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600">
            {summary.resolvedTickets}
          </div>
          <p className="text-xs text-slate-400 mt-1">Replied & closed</p>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search ticket #, subject, customer name, or email..."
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
              { value: '', label: 'All Inquiries' },
              { value: 'OPEN', label: 'Open' },
              { value: 'IN_PROGRESS', label: 'In Progress' },
              { value: 'RESOLVED', label: 'Resolved' },
              { value: 'CLOSED', label: 'Closed' },
            ]}
          />
        </div>
      </div>

      {/* Inquiries Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
            Loading customer support inbox...
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-medium">
            No customer inquiries found matching query.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Ticket #</th>
                  <th className="py-3.5 px-4">Customer Info</th>
                  <th className="py-3.5 px-4">Subject & Message</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((t) => {
                  const initialMsg = t.messages?.[0]?.message || 'No message content';
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-indigo-600">
                        {t.ticketNumber}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        <div className="font-bold text-slate-900 flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {t.customer ? `${t.customer.firstName} ${t.customer.lastName || ''}` : 'Guest User'}
                        </div>
                        <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                          <Mail className="w-3 h-3 text-slate-400" />
                          {t.customer?.email}
                        </div>
                        {t.customer?.phone && (
                          <div className="text-slate-400 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {t.customer.phone}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-bold text-slate-800 truncate">{t.subject}</div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">{initialMsg}</div>
                      </td>
                      <td className="py-3.5 px-4">{getStatusBadge(t.status)}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        {new Date(t.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenReplyModal(t)}
                          className="text-indigo-600 hover:bg-indigo-50 border-indigo-200 font-bold text-xs"
                        >
                          <Send className="w-3.5 h-3.5 mr-1" /> Reply via Email
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-100 bg-slate-50/50">
            <div className="text-xs text-slate-500">
              Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} total inquiries)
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

      {/* Reply via Email Modal */}
      <AppModal
        open={isReplyModalOpen}
        onOpenChange={(open) => {
          setIsReplyModalOpen(open);
          if (!open) setSelectedTicket(null);
        }}
        title="Reply to Customer Inquiry via Email"
        className="sm:max-w-2xl bg-white border border-slate-200 shadow-xl rounded-2xl"
      >
        {selectedTicket && (
          <form onSubmit={handleSendReply} className="space-y-4 text-xs">
            {/* Inquiry Overview */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-indigo-600 font-bold text-xs">{selectedTicket.ticketNumber}</span>
                {getStatusBadge(selectedTicket.status)}
              </div>
              <div className="grid grid-cols-2 gap-2 text-slate-600">
                <div>
                  <span className="text-slate-400 block">Customer Name</span>
                  <strong className="text-slate-800">
                    {selectedTicket.customer?.firstName} {selectedTicket.customer?.lastName || ''}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Recipient Email</span>
                  <strong className="text-indigo-600 font-mono">{selectedTicket.customer?.email}</strong>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200/60">
                <span className="text-slate-400 block font-semibold mb-0.5">Subject: {selectedTicket.subject}</span>
              </div>
            </div>

            {/* Conversation Thread */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5 uppercase text-[10px] tracking-wider">Inquiry Thread</label>
              <div className="max-h-48 overflow-y-auto space-y-2.5 p-3 bg-slate-100/60 rounded-xl border border-slate-200">
                {(selectedTicket.messages || []).map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-xl max-w-[85%] text-xs ${msg.senderType === 'ADMIN'
                        ? 'ml-auto bg-indigo-600 text-white shadow-xs'
                        : 'mr-auto bg-white text-slate-800 border border-slate-200 shadow-xs'
                      }`}
                  >
                    <div className={`text-[10px] font-bold mb-1 ${msg.senderType === 'ADMIN' ? 'text-indigo-100' : 'text-slate-400'}`}>
                      {msg.senderType === 'ADMIN' ? 'Admin Support Team' : `${selectedTicket.customer?.firstName} (Customer)`} • {new Date(msg.createdAt).toLocaleString()}
                    </div>
                    <div className="whitespace-pre-wrap">{msg.message}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Response Composition Box */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">Your Email Reply</label>
              <textarea
                rows={4}
                placeholder="Type your response to the customer... (This will be sent directly to their email inbox)"
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                required
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {/* Status Update Selection */}
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-700">Update Ticket Status:</span>
              <Select
                value={updateStatus}
                onChange={(val) => setUpdateStatus(val as any)}
                getPopupContainer={(triggerNode) => triggerNode.parentElement || document.body}
                className="w-40"
                options={[
                  { value: 'RESOLVED', label: 'Set as RESOLVED' },
                  { value: 'IN_PROGRESS', label: 'Set as IN_PROGRESS' },
                  { value: 'OPEN', label: 'Keep OPEN' },
                  { value: 'CLOSED', label: 'Set as CLOSED' },
                ]}
              />
            </div>

            {/* Submit Actions */}
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsReplyModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSending} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                {isSending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin mr-1.5" /> Sending Email...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-1.5" /> Send Response Email
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </AppModal>
    </div>
  );
}
