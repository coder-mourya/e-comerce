"use client";

import React, { useEffect, useState } from 'react';
import { useWebsiteContext } from '@/config/WebsiteContext';
import { websiteAdminApi } from '@/lib/api/websiteAdmin';
import { Settings, Save, Globe, Mail, Phone, DollarSign, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function WebsiteSettingsPage() {
  const { activeWebsite, refreshWebsites } = useWebsiteContext();
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [saving, setSaving] = useState(false);

  const [settingsList, setSettingsList] = useState<Array<{ key: string; value: string }>>([]);
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');

  useEffect(() => {
    if (activeWebsite) {
      setName(activeWebsite.name || '');
      setDomain(activeWebsite.domain || '');
      setSupportEmail(activeWebsite.supportEmail || '');
      setSupportPhone(activeWebsite.supportPhone || '');
      setCurrency(activeWebsite.currency || 'INR');

      if (activeWebsite.settings && Array.isArray(activeWebsite.settings)) {
        setSettingsList(
          activeWebsite.settings.map((s) => ({
            key: s.key,
            value: typeof s.value === 'string' ? s.value : JSON.stringify(s.value),
          }))
        );
      }
    }
  }, [activeWebsite]);

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWebsite) return;

    try {
      setSaving(true);
      await websiteAdminApi.updateWebsite(activeWebsite.id, {
        name,
        domain: domain || null,
        supportEmail: supportEmail || null,
        supportPhone: supportPhone || null,
        currency,
      });
      await refreshWebsites();
      alert('Website settings updated successfully!');
    } catch (err: any) {
      alert(err?.message || 'Failed to update website settings');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSetting = async () => {
    if (!activeWebsite || !newKey) return;
    try {
      await websiteAdminApi.updateWebsiteSetting(activeWebsite.id, newKey, newValue);
      await refreshWebsites();
      setNewKey('');
      setNewValue('');
    } catch (err: any) {
      alert(err?.message || 'Failed to add setting');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <Settings className="h-6 w-6 text-indigo-600" />
          Website Settings
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure general information, support contacts, and custom key-value settings for {activeWebsite?.name || 'active website'}.
        </p>
      </div>

      {!activeWebsite ? (
        <div className="p-8 text-center text-sm text-slate-400 bg-white rounded-3xl border">
          No active website selected.
        </div>
      ) : (
        <form onSubmit={handleSaveGeneral} className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <h2 className="text-base font-bold text-slate-900 border-b pb-3">General Information</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Website Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Website Code (Read Only)</Label>
              <Input value={activeWebsite.code} disabled className="bg-slate-50 font-mono text-xs" />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Domain / URL</Label>
              <Input
                placeholder="store.example.com"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Currency</Label>
              <Input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="INR" />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Support Email</Label>
              <Input
                type="email"
                placeholder="support@example.com"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Support Phone</Label>
              <Input
                placeholder="+91 9876543210"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <Button
              type="submit"
              disabled={saving}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl gap-2 shadow-md shadow-indigo-600/20"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save General Settings'}
            </Button>
          </div>
        </form>
      )}

      {/* Dynamic Key-Value Settings */}
      {activeWebsite && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900 border-b pb-3">Custom Website Settings</h2>

          <div className="flex items-center gap-3">
            <Input
              placeholder="Setting Key (e.g. TAX_PERCENT)"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              className="font-mono text-xs"
            />
            <Input
              placeholder="Setting Value (e.g. 18)"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
            />
            <Button
              onClick={handleAddSetting}
              type="button"
              className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl gap-1"
            >
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>

          {settingsList.length > 0 && (
            <div className="divide-y border rounded-2xl overflow-hidden mt-4">
              {settingsList.map((s) => (
                <div key={s.key} className="p-3.5 flex items-center justify-between text-sm bg-slate-50/50">
                  <span className="font-mono font-bold text-indigo-700 text-xs">{s.key}</span>
                  <span className="text-slate-600 text-xs font-mono">{s.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
