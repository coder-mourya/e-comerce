"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { RotateCw, Menu } from "lucide-react"

interface HeaderProps {
  title: React.ReactNode
  onSync?: () => void
  syncing?: boolean
  onToggleSidebar?: () => void
  sidebarCollapsed?: boolean
  extra?: React.ReactNode
}

export function Header({ title, onSync, syncing = false, onToggleSidebar, sidebarCollapsed, extra }: HeaderProps) {
  return (
    <header className="flex min-h-16 lg:h-16 flex-col lg:flex-row lg:items-center justify-between border-b bg-white px-6 py-3 lg:py-0 shrink-0 gap-3">
      <div className="flex items-center gap-4 text-gray-900 w-full lg:w-auto">
        <Menu 
          className="h-5 w-5 text-gray-500 cursor-pointer hover:text-gray-900 shrink-0" 
          onClick={onToggleSidebar}
        />
        {typeof title === "string" ? (
          <h1 className="text-lg font-semibold text-gray-900 capitalize truncate">{title}</h1>
        ) : (
          <div className="text-lg font-semibold text-gray-900 truncate w-full lg:w-auto">{title}</div>
        )}
      </div>
      <div className="flex items-center gap-2 lg:gap-4 flex-wrap w-full lg:w-auto justify-end">
        {extra}
        {onSync && (
          <Button
            variant="outline"
            onClick={onSync}
            className="flex items-center gap-2 text-gray-700 border-gray-300 font-medium shrink-0 h-9"
            disabled={syncing}
          >
            <RotateCw className={`h-4 w-4 text-gray-500 ${syncing ? 'animate-spin' : ''}`} />
            Sync
          </Button>
        )}
      </div>
    </header>
  )
}
