"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { AppModal } from "@/components/ui/AppModal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useChangePasswordMutation } from "@/lib/redux/features/auth/authApi"
import { logout, updateUser } from "@/lib/redux/features/auth/authSlice"
import { useAppDispatch } from "@/lib/redux/store"
import { usePermission } from "@/hooks/usePermission"
import { showToast } from "@/lib/toast"
import { Eye, EyeOff, Loader2 } from "lucide-react"

interface ChangePasswordModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ChangePasswordModal({ open, onOpenChange }: ChangePasswordModalProps) {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const { user } = usePermission()
  const [changePassword, { isLoading }] = useChangePasswordMutation()

  // Form states
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // Password visibility
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  // Validation / Error states
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const resetForm = () => {
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
    setShowCurrent(false)
    setShowNew(false)
    setShowConfirm(false)
    setError("")
    setFieldErrors({})
  }

  const validate = (isSubmit = false) => {
    const errors: Record<string, string> = {}
    let isValid = true

    if (isSubmit && !currentPassword) {
      errors.currentPassword = "Current password is required"
      isValid = false
    }

    if (isSubmit && !newPassword) {
      errors.newPassword = "New password is required"
      isValid = false
    } else if (newPassword) {
      if (newPassword.length < 8) {
        errors.newPassword = "Password must be at least 8 characters"
        isValid = false
      } else if (newPassword.length > 15) {
        errors.newPassword = "Password must be at most 15 characters"
        isValid = false
      } else if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword) || !/[!@#$%^&*(),.?":{}|<>]/.test(newPassword)) {
        errors.newPassword = "Password must contain uppercase, lowercase, number, and special character"
        isValid = false
      }
    }

    if (isSubmit && !confirmPassword) {
      errors.confirmPassword = "Confirm password is required"
      isValid = false
    } else if (confirmPassword && confirmPassword !== newPassword) {
      errors.confirmPassword = "Passwords do not match"
      isValid = false
    }

    if (newPassword && currentPassword && newPassword === currentPassword) {
      errors.newPassword = "New password cannot be the same as the current password"
      isValid = false
    }

    setFieldErrors(errors)
    return isValid
  }

  // Debounced input validation trigger
  React.useEffect(() => {
    // If all fields are empty, clear error styles
    if (!currentPassword && !newPassword && !confirmPassword) {
      setFieldErrors({})
      return;
    }

    const timer = setTimeout(() => {
      validate(false)
    }, 400) // 400ms debounce

    return () => clearTimeout(timer)
  }, [currentPassword, newPassword, confirmPassword])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!validate(true)) return

    try {
      const response = await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      }).unwrap()

      if (response.success) {
        showToast.success("Password updated successfully.")
        if (user) {
          dispatch(updateUser({
            ...user,
            hasChangedTemporaryPassword: true
          }))
        }
        resetForm()
        onOpenChange(false)
        router.push("/website-admin")
      } else {
        setError(response.message || "Failed to update password")
      }
    } catch (err: any) {
      setError(
        err?.data?.error?.message ||
        err?.data?.message ||
        err?.message ||
        "An error occurred while changing password"
      )
    }
  }

  const handleClose = () => {
    resetForm()
    onOpenChange(false)
  }

  const footer = (
    <div className="flex justify-end gap-3 w-full">
      <Button
        type="button"
        variant="outline"
        onClick={handleClose}
        disabled={isLoading}
        className="cursor-pointer border-gray-300 font-semibold"
      >
        Cancel
      </Button>
      <Button
        type="submit"
        onClick={handleSubmit}
        disabled={isLoading}
        className="cursor-pointer bg-[#813BF4] hover:bg-[#6b25db] font-semibold text-white min-w-[120px]"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Updating...
          </>
        ) : (
          "Update Password"
        )}
      </Button>
    </div>
  )

  return (
    <AppModal
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) handleClose()
        else onOpenChange(isOpen)
      }}
      title="Change Password"
      footer={footer}
    >
      <form onSubmit={handleSubmit} className="space-y-4 pr-1">
        {error && (
          <div className="text-xs font-semibold text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">
            {error}
          </div>
        )}

        {/* Current Password */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Current Password</label>
          <div className="relative flex items-center bg-white border border-gray-200 rounded-lg focus-within:border-[#813BF4] transition-colors shadow-sm">
            <Input
              type={showCurrent ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value)
                if (fieldErrors.currentPassword) {
                  setFieldErrors((prev) => ({ ...prev, currentPassword: "" }))
                }
              }}
              className="border-none shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 pr-10 font-medium text-sm w-full"
              placeholder="Enter current password"
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={() => setShowCurrent(!showCurrent)}
              className="absolute right-3 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.currentPassword && (
            <p className="text-xs text-red-500 font-semibold">{fieldErrors.currentPassword}</p>
          )}
        </div>

        {/* New Password */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">New Password</label>
          <div className="relative flex items-center bg-white border border-gray-200 rounded-lg focus-within:border-[#813BF4] transition-colors shadow-sm">
            <Input
              type={showNew ? "text" : "password"}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value)
                if (fieldErrors.newPassword) {
                  setFieldErrors((prev) => ({ ...prev, newPassword: "" }))
                }
              }}
              className="border-none shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 pr-10 font-medium text-sm w-full"
              placeholder="Enter new password"
              disabled={isLoading}
              maxLength={15}
            />
            <button
              type="button"
              onClick={() => setShowNew(!showNew)}
              className="absolute right-3 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.newPassword && (
            <p className="text-xs text-red-500 font-semibold">{fieldErrors.newPassword}</p>
          )}
        </div>

        {/* Confirm Password */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Confirm New Password</label>
          <div className="relative flex items-center bg-white border border-gray-200 rounded-lg focus-within:border-[#813BF4] transition-colors shadow-sm">
            <Input
              type={showConfirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value)
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }))
                }
              }}
              className="border-none shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 pr-10 font-medium text-sm w-full"
              placeholder="Confirm new password"
              disabled={isLoading}
              maxLength={15}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p className="text-xs text-red-500 font-semibold">{fieldErrors.confirmPassword}</p>
          )}
        </div>
      </form>
    </AppModal>
  )
}
