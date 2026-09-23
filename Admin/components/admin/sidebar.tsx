"use client"

import React, { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Users,
  HeartHandshakeIcon,
  Package,
  ShieldAlert,
  Sliders,
  Scale,
  FileText,
  ClipboardList,
  LogOut,
  Lock,
  Layers,
  Globe,
} from "lucide-react"
import Image from "next/image"
import Logo from "../../assets/img/logo.svg"
import { Tooltip } from "antd"
import { usePermission } from "@/hooks/usePermission"
import { useAppDispatch } from "@/lib/redux/store"
import { logout as logoutAction } from "@/lib/redux/features/auth/authSlice"
import { useLogoutApiMutation } from "@/lib/redux/features/auth/authApi"
import { websiteAdminApi } from "@/lib/api/websiteAdmin"
import { ChangePasswordModal } from "./ChangePasswordModal"

interface NavItem {
  name: string
  href: string
  icon: any
  permission?: string
}

const navigationItems: NavItem[] = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    permission: "dashboard.view",
  },
  {
    name: "Roles & permission",
    href: "/dashboard/roles",
    icon: ShieldAlert,
    permission: "roles.view",
  },
  {
    name: "Products",
    href: "/dashboard/products",
    icon: Package,
    permission: "products.view",
  },
  {
    name: "Level Management",
    href: "/dashboard/levels",
    icon: Layers,
    permission: "levels.view",
  },
  {
    name: "Team management",
    href: "/dashboard/team",
    icon: Users,
    permission: "users.view",
  },
  {
    name: "Distributors",
    href: "/dashboard/distributors",
    icon: HeartHandshakeIcon,
    permission: "distributors.view",
  },
  {
    name: "Measurements",
    href: "/dashboard/measurements",
    icon: ClipboardList,
    permission: "measurements.view",
  },
  // {
  //   name: "Reports",
  //   href: "/dashboard/reports",
  //   icon: FileText,
  //   permission: "reports.view",
  // },
  {
    name: "Dynamic fields",
    href: "/dashboard/fields",
    icon: Sliders,
    permission: "fields.view",
  },
]

interface SidebarProps {
  collapsed?: boolean
  onNavigate?: () => void
}

export function Sidebar({ collapsed = false, onNavigate }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const dispatch = useAppDispatch()
  const { hasPermission, user } = usePermission()

  const [showLogout, setShowLogout] = useState(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)
  const [logoutApi] = useLogoutApiMutation()
  const popoverRef = useRef<HTMLDivElement>(null)

  const visibleItems = navigationItems.filter((item) => {
    if (item.permission) {
      return hasPermission(item.permission)
    }
    return true
  })

  const handleLogout = async () => {
    try {
      const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refreshToken') : null;
      if (refreshToken) {
        await logoutApi({ refreshToken }).unwrap();
      }
    } catch (err) {
      // Silently catch network/API errors
    }
    dispatch(logoutAction())
    router.push("/login")
  }

  // Close popover when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setShowLogout(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const initial = user?.name?.charAt(0) || "U"

  return (
    <div className={cn(
      "flex h-screen flex-col bg-[#081521] text-white transition-all duration-300 shrink-0 z-50 overflow-hidden",
      "lg:relative fixed inset-y-0 left-0 w-64",
      collapsed
        ? "-translate-x-full lg:translate-x-0 lg:w-20"
        : "translate-x-0 lg:w-64"
    )}>
      {/* Header / Logo */}
      <div className="relative flex h-16 items-center px-3 border-b border-gray-800 bg-[#081521] justify-center overflow-hidden shrink-0">
        <div className={cn(
          "font-bold text-[#813BF4] text-xl tracking-wider select-none transition-all duration-300 absolute",
          collapsed ? "opacity-100 scale-100" : "opacity-0 scale-75 pointer-events-none"
        )}>
          iM
        </div>
        <div className={cn(
          "transition-all duration-300 w-full h-full flex items-center justify-center",
          collapsed ? "opacity-0 scale-75 pointer-events-none" : "opacity-100 scale-100"
        )}>
          <Image src={Logo} alt="Logo" width={220} height={66} priority style={{ objectFit: 'contain' }} className="w-full h-full py-1" />
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        {visibleItems.map((item) => {
          const Icon = item.icon
          const isActive = item.href === '/dashboard'
            ? pathname === '/dashboard'
            : (pathname === item.href || pathname.startsWith(item.href + '/'))

          const linkContent = (
            <Link
              href={item.href}
              onClick={() => onNavigate?.()}
              className={cn(
                "flex items-center rounded-lg py-2.5 text-sm font-medium transition-all duration-300",
                collapsed ? "justify-center px-0 w-12 h-12 mx-auto" : "gap-3 px-3",
                isActive
                  ? "bg-[#F2EBFE] text-[#813BF4] font-semibold"
                  : "text-gray-300 hover:bg-[#122334] hover:text-white"
              )}
            >
              <Icon className={cn("h-5 w-5 shrink-0", isActive ? "text-[#813BF4]" : "text-gray-400")} />
              <span className={cn(
                "transition-all duration-300 whitespace-nowrap overflow-hidden origin-left",
                collapsed ? "w-0 opacity-0 scale-x-0" : "w-auto opacity-100 scale-x-100"
              )}>
                {item.name}
              </span>
            </Link>
          )

          if (collapsed) {
            return (
              <Tooltip key={item.name} title={item.name} placement="right" color="white" styles={{ container: { color: '#000' } }}>
                {linkContent}
              </Tooltip>
            )
          }

          return (
            <React.Fragment key={item.name}>
              {linkContent}
            </React.Fragment>
          )
        })}
      </nav>

      {/* User Info / Logout Bottom Block */}
      {user && (
        <div className="relative border-t border-gray-800 p-4" ref={popoverRef}>
          {showLogout && (
            <div className={cn(
              "absolute bottom-16 bg-white rounded-lg shadow-xl border border-gray-200 py-1 text-gray-900 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150",
              collapsed ? "left-2 w-44" : "left-4 right-4"
            )}>
              <Link
                href="/website-admin"
                onClick={() => {
                  setShowLogout(false);
                  if (typeof window !== 'undefined') localStorage.setItem('active_location', 'WEBSITE_ADMIN');
                  websiteAdminApi.updateAdminPreference({ lastLocation: 'WEBSITE_ADMIN' }).catch(() => {});
                }}
                className="flex items-center w-full gap-2 px-4 py-2.5 text-sm text-indigo-600 hover:bg-indigo-50 transition-colors font-semibold text-left cursor-pointer"
              >
                <Globe className="h-4 w-4 text-indigo-600" />
                Website Admin
              </Link>
              <div className="border-t border-gray-100 my-1" />
              <button
                onClick={() => {
                  setChangePasswordOpen(true)
                  setShowLogout(false)
                }}
                className="flex items-center w-full gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors font-semibold text-left cursor-pointer"
              >
                <Lock className="h-4 w-4 text-gray-500" />
                Change Password
              </button>
              <div className="border-t border-gray-100 my-1" />
              <button
                onClick={handleLogout}
                className="flex items-center w-full gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-gray-50 transition-colors font-semibold text-left cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          )}

          <div
            onClick={() => setShowLogout(!showLogout)}
            className={cn(
              "flex items-center rounded-lg cursor-pointer hover:bg-[#122334] transition-all duration-200",
              collapsed ? "justify-center p-1 w-12 h-12 mx-auto" : "gap-3 p-2"
            )}
          >
            {/* Avatar */}
            {collapsed ? (
              <Tooltip title={`${user.name || "User"} (${user.email})`} placement="right" color="white" styles={{ container: { color: '#000' } }}>
                <div className="w-10 h-10 rounded-full bg-[#813BF4] flex items-center justify-center font-bold text-white uppercase text-base shrink-0">
                  {initial}
                </div>
              </Tooltip>
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#813BF4] flex items-center justify-center font-bold text-white uppercase text-base shrink-0">
                {initial}
              </div>
            )}

            {/* Name/Email */}
            <div className={cn(
              "transition-all duration-300 overflow-hidden origin-left flex flex-col",
              collapsed ? "w-0 opacity-0 scale-x-0" : "w-36 opacity-100 scale-x-100"
            )}>
              <div className="text-sm font-semibold truncate capitalize text-left">
                {user.name || "User"}
              </div>
              <div className="text-xs text-gray-400 truncate text-left">
                {user.email}
              </div>
            </div>
          </div>
        </div>
      )}
      <ChangePasswordModal open={changePasswordOpen} onOpenChange={setChangePasswordOpen} />
    </div>
  )
}
