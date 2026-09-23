"use client"

import React from "react"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog"

interface AppModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
}

export function AppModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: AppModalProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className={className || "sm:max-w-md bg-white border border-gray-200 shadow-lg rounded-lg"}>
        <AlertDialogHeader className="border-b border-gray-100 pb-3 text-left">
          <AlertDialogTitle className="text-lg font-bold text-gray-900">{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription className="text-xs text-gray-500 mt-1">
              {description}
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <div className="py-4 text-sm text-gray-700">{children}</div>
        {footer && (
          <AlertDialogFooter className="border-t border-gray-100 pt-3 flex justify-end gap-2">
            {footer}
          </AlertDialogFooter>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
