"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useWebsiteContext } from '@/config/WebsiteContext';
import { usePermission } from '@/hooks/usePermission';
import {
  LayoutDashboard,
  Users,
  Package,
  FolderTree,
  Boxes,
  ShoppingCart,
  CreditCard,
  Wallet,
  Headphones,
  Truck,
  UserCheck,
  Globe,
  ArrowLeftRight,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

const navItems = [
  { href: '/website-admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/website-admin/customers', label: 'Customers', icon: Users },
  { href: '/website-admin/products', label: 'Products', icon: Package },
  { href: '/website-admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/website-admin/inventory', label: 'Inventory', icon: Boxes },
  { href: '/website-admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/website-admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/website-admin/wallets', label: 'Wallets', icon: Wallet },
  { href: '/website-admin/support', label: 'Support', icon: Headphones },
  { href: '/website-admin/delivery', label: 'Delivery', icon: Truck },
  { href: '/website-admin/subadmins', label: 'Subadmins', icon: UserCheck },
];

export function WebsiteAdminSidebar({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = usePermission();
  const { logout } = useAuth();
  const { switchLocation } = useWebsiteContext();

  const isSubadmin = user?.userType === 'WEBSITE_SUBADMIN' || (user as any)?.isSubadmin;

  const handleSwitchToExistingAdmin = async () => {
    await switchLocation('EXISTING_ADMIN');
    router.push('/dashboard');
  };

  return (
    <aside
      className={`bg-slate-900 text-white flex flex-col transition-all duration-300 z-50 ${collapsed ? 'w-20' : 'w-64'
        }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center text-white font-bold text-lg flex-shrink-0 shadow-lg shadow-indigo-500/20">
            <Globe className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm text-slate-100 truncate">Website Admin</span>
              <span className="text-[11px] text-indigo-400 font-medium truncate">
                E-Commerce Management
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Switch Location Banner for Main Admin - Commented out */}
      {/* {!isSubadmin && (
        <div className="p-3 border-b border-slate-800/80">
          <button
            onClick={handleSwitchToExistingAdmin}
            className={`w-full flex items-center gap-2 py-2 px-3 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold transition-all ${collapsed ? 'justify-center' : 'justify-start'
              }`}
            title="Switch to Existing Imag Admin"
          >
            <ArrowLeftRight className="h-4 w-4 text-indigo-400 flex-shrink-0" />
            {!collapsed && <span>Existing Admin</span>}
          </button>
        </div>
      )} */}

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems
          .filter((item) => !(isSubadmin && item.href === '/website-admin/subadmins'))
          .map((item) => {
            const isActive = pathname === item.href || (item.href !== '/website-admin' && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  } ${collapsed ? 'justify-center' : 'justify-start'}`}
                title={collapsed ? item.label : undefined}
              >
                <Icon className={`h-5 w-5 flex-shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
      </div>

      {/* User Footer */}
      <div className="p-3 border-t border-slate-800 flex items-center justify-between">
        {!collapsed && (
          <div className="flex flex-col min-w-0 pr-2">
            <span className="text-xs font-semibold text-slate-200 truncate">{user?.name || user?.email}</span>
            <span className="text-[10px] text-slate-400 truncate uppercase tracking-wider font-semibold">
              {isSubadmin ? 'Subadmin' : 'Main Admin'}
            </span>
          </div>
        )}
        <button
          onClick={logout}
          className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
