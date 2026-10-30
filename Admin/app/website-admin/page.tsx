"use client";

import React from 'react';
import { useWebsiteContext } from '@/config/WebsiteContext';
import { useGetDashboardStatsQuery, RecentOrderRecord } from '@/lib/redux/features/website-admin/dashboard/dashboardApi';
import {
  Globe,
  Users,
  Package,
  ShoppingCart,
  Boxes,
  UserCheck,
  Settings,
  ArrowUpRight,
  TrendingUp,
  AlertCircle,
  IndianRupee,
  Headphones,
  Clock,
} from 'lucide-react';
import Link from 'next/link';

export default function WebsiteAdminDashboard() {
  const { activeWebsite, loading: websiteLoading } = useWebsiteContext();

  const { data: stats, isLoading: statsLoading } = useGetDashboardStatsQuery(
    { websiteId: activeWebsite?.id || '' },
    { skip: !activeWebsite?.id }
  );

  if (websiteLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-slate-400 text-sm font-medium">Loading website data...</div>
      </div>
    );
  }

  if (!activeWebsite) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center max-w-xl mx-auto my-12 shadow-sm">
        <div className="h-16 w-16 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 mx-auto mb-4">
          <Globe className="h-8 w-8 text-indigo-600 animate-pulse" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Initializing Website Admin</h2>
        <p className="text-slate-500 text-sm">
          Setting up your website dashboard context...
        </p>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Revenue',
      value: `₹${(stats?.totalRevenue || 0).toLocaleString('en-IN')}`,
      icon: IndianRupee,
      href: '/website-admin/orders',
      color: 'bg-emerald-500/10 text-emerald-600',
    },
    {
      title: 'Total Products',
      value: stats?.totalProducts ?? (activeWebsite._count?.products || 0),
      icon: Package,
      href: '/website-admin/products',
      color: 'bg-indigo-500/10 text-indigo-600',
    },
    {
      title: 'Total Orders',
      value: stats?.totalOrders ?? (activeWebsite._count?.orders || 0),
      icon: ShoppingCart,
      href: '/website-admin/orders',
      color: 'bg-blue-500/10 text-blue-600',
    },
    {
      title: 'Active Customers',
      value: stats?.activeCustomers ?? (activeWebsite._count?.customers || 0),
      icon: Users,
      href: '/website-admin/customers',
      color: 'bg-purple-500/10 text-purple-600',
    },
    {
      title: 'Pending Support',
      value: stats?.pendingSupportTickets ?? 0,
      icon: Headphones,
      href: '/website-admin/support',
      color: 'bg-amber-500/10 text-amber-600',
    },
    {
      title: 'Subadmins',
      value: stats?.totalSubadmins ?? (activeWebsite._count?.subadmins || 0),
      icon: UserCheck,
      href: '/website-admin/subadmins',
      color: 'bg-rose-500/10 text-rose-600',
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-8 text-white shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-indigo-500/30 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-indigo-200 border border-indigo-400/30 mb-4">
            <Globe className="h-3.5 w-3.5" />
            Active Website Overview
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mb-2">
            {activeWebsite.name}
          </h1>
          {/*   <p className="text-indigo-200 text-sm leading-relaxed mb-4">
            Website Code: <code className="bg-white/10 px-2 py-0.5 rounded text-white font-mono">{activeWebsite.code}</code>
            {activeWebsite.domain && <span className="ml-3">Domain: <span className="underline">{activeWebsite.domain}</span></span>}
          </p>

          */}
        </div>
        <div className="absolute right-0 bottom-0 opacity-10 translate-x-10 translate-y-10 pointer-events-none">
          <Globe className="h-96 w-96 text-white" />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${card.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <ArrowUpRight className="h-5 w-5 text-slate-300 group-hover:text-indigo-600 transition-colors" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mb-1">
                {statsLoading ? '...' : card.value}
              </div>
              <div className="text-xs font-semibold text-slate-500">{card.title}</div>
            </Link>
          );
        })}
      </div>

      {/* Recent Activity & Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders Feed */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="h-5 w-5 text-indigo-600" />
              Recent Orders
            </h2>
            <Link href="/website-admin/orders" className="text-xs font-semibold text-indigo-600 hover:underline">
              View All Orders →
            </Link>
          </div>

          {statsLoading ? (
            <div className="p-8 text-center text-slate-400 text-xs">Loading recent orders...</div>
          ) : !stats?.recentOrders || stats.recentOrders.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">No orders recorded yet for this website.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.recentOrders.map((order: RecentOrderRecord) => (
                <div key={order.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono font-bold text-indigo-600">{order.orderNumber}</span>
                    <div className="text-slate-500 text-[11px]">
                      {order.customer ? `${order.customer.firstName} ${order.customer.lastName || ''}` : 'Guest Customer'}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-800">₹{Number(order.totalAmount).toLocaleString('en-IN')}</span>
                    <div className="text-[10px] uppercase font-bold text-slate-400">{order.status}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Management Shortcuts */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-indigo-600" />
            Quick Navigation
          </h2>
          <div className="grid grid-cols-1 gap-3">
            {[
              { label: 'Products & Catalog', href: '/website-admin/products', icon: Package },
              { label: 'Orders & Fulfillment', href: '/website-admin/orders', icon: ShoppingCart },
              { label: 'Customer Support', href: '/website-admin/support', icon: Headphones },
              { label: 'Inventory & Stock', href: '/website-admin/inventory', icon: Boxes },
              { label: 'Subadmin Team', href: '/website-admin/subadmins', icon: UserCheck },
              { label: 'Website Settings', href: '/website-admin/settings', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 hover:bg-indigo-50/70 border border-slate-100 hover:border-indigo-200 transition-all text-slate-700 hover:text-indigo-900 font-semibold text-xs group"
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                    <span>{item.label}</span>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 transition-colors" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
