"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useWebsiteContext } from '@/config/WebsiteContext';
import { Globe, Plus, Check, ChevronDown, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { websiteAdminApi } from '@/lib/api/websiteAdmin';

export function WebsiteSwitcher() {
  const { websites, activeWebsite, selectWebsite, refreshWebsites } = useWebsiteContext();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [domain, setDomain] = useState('');
  const [creating, setCreating] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code) return;
    try {
      setCreating(true);
      const created = await websiteAdminApi.createWebsite({
        name,
        code: code.toLowerCase().trim().replace(/\s+/g, '-'),
        domain: domain || null,
      });
      await refreshWebsites();
      if (created?.id) {
        await selectWebsite(created.id);
      }
      setCreateOpen(false);
      setName('');
      setCode('');
      setDomain('');
    } catch (err: any) {
      alert(err?.message || 'Failed to create website');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="outline"
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center gap-2 border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100/50 text-indigo-900 font-semibold px-3 py-1.5 h-9 rounded-xl shadow-xs transition-all"
      >
        <Globe className="h-4 w-4 text-indigo-600 flex-shrink-0" />
        <span className="max-w-[150px] truncate text-sm">
          {activeWebsite ? activeWebsite.name : 'Select Website'}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-indigo-400 flex-shrink-0 ml-1" />
      </Button>

      {dropdownOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl p-2 shadow-2xl border border-gray-100 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider px-3 py-1.5">
            E-Commerce Websites
          </div>
          <div className="my-1 border-t border-gray-100" />
          <div className="max-h-60 overflow-y-auto space-y-0.5">
            {websites.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-gray-400">
                No websites found
              </div>
            ) : (
              websites.map((w) => {
                const isSelected = activeWebsite?.id === w.id;
                return (
                  <div
                    key={w.id}
                    onClick={() => {
                      selectWebsite(w.id);
                      setDropdownOpen(false);
                    }}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                      isSelected ? 'bg-indigo-50 text-indigo-900 font-semibold' : 'hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Building2 className={`h-4 w-4 ${isSelected ? 'text-indigo-600' : 'text-gray-400'}`} />
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm truncate">{w.name}</span>
                        <span className="text-[11px] text-gray-400 font-mono truncate">{w.code}</span>
                      </div>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-indigo-600 flex-shrink-0 ml-2" />}
                  </div>
                );
              })
            )}
          </div>
          <div className="my-1 border-t border-gray-100" />
          <button
            onClick={() => {
              setDropdownOpen(false);
              setCreateOpen(true);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-indigo-600 font-semibold rounded-xl cursor-pointer hover:bg-indigo-50/70 transition-colors text-left"
          >
            <Plus className="h-4 w-4" />
            Create New Website
          </button>
        </div>
      )}

      <AppModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create E-Commerce Website"
        description="Add a new website instance for managing isolated products, customers, and orders."
      >
        <form onSubmit={handleCreate} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">Website Name</Label>
            <Input
              placeholder="e.g. Dental Store India"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!code) {
                  setCode(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'));
                }
              }}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">Website Code (Identifier)</Label>
            <Input
              placeholder="e.g. dental-in"
              value={code}
              onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">Domain (Optional)</Label>
            <Input
              placeholder="e.g. store.dental.com"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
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
              {creating ? 'Creating...' : 'Create Website'}
            </Button>
          </div>
        </form>
      </AppModal>
    </div>
  );
}
