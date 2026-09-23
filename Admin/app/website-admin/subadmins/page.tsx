"use client";

import React, { useEffect, useState } from 'react';
import { useWebsiteContext } from '@/config/WebsiteContext';
import { websiteAdminApi, WebsiteSubadmin } from '@/lib/api/websiteAdmin';
import {
  UserCheck,
  Plus,
  Mail,
  CheckCircle,
  XCircle,
  Copy,
  Check,
  Key,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { usePermission } from '@/hooks/usePermission';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { showToast } from '@/lib/toast';

export default function SubadminsPage() {
  const router = useRouter();
  const { user } = usePermission();
  const { activeWebsite } = useWebsiteContext();
  const [subadmins, setSubadmins] = useState<WebsiteSubadmin[]>([]);
  const [loading, setLoading] = useState(true);

  const isSubadmin = user?.userType === 'WEBSITE_SUBADMIN' || (user as any)?.isSubadmin;

  useEffect(() => {
    if (isSubadmin) {
      router.push('/website-admin');
    }
  }, [isSubadmin, router]);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [creating, setCreating] = useState(false);

  const [tempPassModal, setTempPassModal] = useState<{ open: boolean; pass: string; email: string }>({
    open: false,
    pass: '',
    email: '',
  });
  const [copied, setCopied] = useState(false);

  const loadSubadmins = async () => {
    if (!activeWebsite) return;
    try {
      setLoading(true);
      const data = await websiteAdminApi.getSubadmins(activeWebsite.id);
      setSubadmins(data);
    } catch (err) {
      console.error('Failed to load subadmins:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubadmins();
  }, [activeWebsite]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWebsite || !name || !email) return;

    try {
      setCreating(true);
      const res = await websiteAdminApi.createSubadmin({
        websiteId: activeWebsite.id,
        name,
        email,
        phone: phone || null,
      });

      setCreateOpen(false);
      setName('');
      setEmail('');
      setPhone('');
      await loadSubadmins();

      showToast.success('Subadmin account created successfully');
      if (res && res.temporaryPassword) {
        setTempPassModal({
          open: true,
          pass: res.temporaryPassword,
          email: res.subadmin.email,
        });
      }
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to create subadmin');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (subadmin: WebsiteSubadmin) => {
    const nextStatus = subadmin.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await websiteAdminApi.updateSubadminStatus(subadmin.id, nextStatus);
      showToast.success(`Subadmin status updated to ${nextStatus}`);
      await loadSubadmins();
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to update subadmin status');
    }
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(tempPassModal.pass);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <UserCheck className="h-6 w-6 text-indigo-600" />
            Website Subadmin Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage subadmin access scoped to {activeWebsite?.name || 'the active website'}.
          </p>
        </div>

        <Button
          onClick={() => setCreateOpen(true)}
          disabled={!activeWebsite}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl gap-2 shadow-md shadow-indigo-600/20"
        >
          <Plus className="h-4 w-4" />
          Create Subadmin
        </Button>
      </div>

      {/* Subadmins List Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400">Loading subadmins...</div>
        ) : subadmins.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No subadmins found for this website. Click "Create Subadmin" to add one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-xs uppercase font-bold text-slate-400 border-b border-slate-200/80">
                <tr>
                  <th className="py-3.5 px-6">Name & Email</th>
                  <th className="py-3.5 px-6">Phone</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Last Login</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subadmins.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-900">{s.name}</div>
                      <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Mail className="h-3 w-3" />
                        {s.email}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-600">
                      {s.phone || '—'}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          s.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {s.status === 'ACTIVE' ? (
                          <CheckCircle className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {s.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-500">
                      {s.lastLoginAt ? new Date(s.lastLoginAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleStatus(s)}
                        className="rounded-lg text-xs"
                      >
                        {s.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <AppModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create Website Subadmin"
        description="Add a new subadmin user with full access to this website."
      >
        <form onSubmit={handleCreate} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700">Full Name</Label>
            <Input
              placeholder="Enter full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700">Email Address</Label>
            <Input
              type="email"
              placeholder="Enter email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700">Phone (Optional)</Label>
            <Input
              placeholder="Enter phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="pt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={creating}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
            >
              {creating ? 'Creating...' : 'Create Subadmin'}
            </Button>
          </div>
        </form>
      </AppModal>

      {/* Generated Password Modal */}
      <AppModal
        open={tempPassModal.open}
        onOpenChange={(op: boolean) => setTempPassModal((prev) => ({ ...prev, open: op }))}
        title="Subadmin Credentials Created"
        description={`Subadmin account created for ${tempPassModal.email}. Copy the temporary password below:`}
      >
        <div className="space-y-4 pt-1">
          <div className="flex items-center justify-between p-3.5 bg-slate-100 rounded-2xl border border-slate-200">
            <code className="font-mono text-sm font-bold text-indigo-700 select-all">
              {tempPassModal.pass}
            </code>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleCopyPassword}
              className="h-8 gap-1.5 text-xs text-slate-600 hover:text-indigo-600"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <div className="pt-2 flex justify-end">
            <Button
              onClick={() => setTempPassModal((prev) => ({ ...prev, open: false }))}
              className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl"
            >
              Done
            </Button>
          </div>
        </div>
      </AppModal>
    </div>
  );
}
