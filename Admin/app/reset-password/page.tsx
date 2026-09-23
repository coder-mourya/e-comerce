"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Eye, EyeOff } from "lucide-react"
import { Suspense } from "react"

const resetPasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  confirmPassword: z.string().min(8, "Password must be at least 8 characters").max(128),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
})

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>

function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get("token")

  const [error, setError] = useState<string>("")
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  // Token state checking
  const [isTokenInvalid, setIsTokenInvalid] = useState(false)

  // Password visibility toggles
  const [showPass, setShowPass] = useState(false)
  const [showConfirmPass, setShowConfirmPass] = useState(false)

  useEffect(() => {
    if (!token) {
      setIsTokenInvalid(true)
    }
  }, [token])

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  })

  const onSubmit = async (data: ResetPasswordFormValues) => {
    if (!token) {
      setIsTokenInvalid(true)
      return
    }

    setError("")
    setLoading(true)
    try {
      const response = await api.post<any>("/auth/reset-password", {
        token,
        password: data.password,
        confirmPassword: data.confirmPassword,
      }) as any

      if (response.success || response.status === "success" || response.data?.message) {
        setSuccess(true)
      } else {
        setError("Failed to reset password.\nPlease request a new password reset link.")
      }
    } catch (err: any) {
      const msg = err.message || ""
      if (msg.includes("Invalid or expired reset token") || err.code === "INVALID_RESET_TOKEN") {
        setIsTokenInvalid(true)
      } else {
        setError("Failed to reset password.\nPlease request a new password reset link.")
      }
    } finally {
      setLoading(false)
    }
  }

  if (isTokenInvalid) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <Card className="w-full max-w-md border-gray-100 shadow-xl rounded-2xl">
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <CardTitle className="text-2xl font-extrabold text-gray-900">Reset Link Expired</CardTitle>
            <CardDescription className="text-sm text-gray-500">
              Your password reset link is invalid or has expired.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-sm text-center text-gray-600 leading-relaxed">
              For security reasons, password reset links expire after 1 hour and can only be used once. Please request a new link to proceed.
            </p>
            <Link href="/forgot-password" className="block w-full">
              <Button className="w-full h-11 bg-[#813BF4] hover:bg-[#6b25db] font-bold rounded-lg cursor-pointer">
                Back to Forgot Password
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <Card className="w-full max-w-md border-gray-100 shadow-xl rounded-2xl">
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <CardTitle className="text-2xl font-extrabold text-gray-900">Password Updated Successfully</CardTitle>
            <CardDescription className="text-sm text-gray-500">
              Your password has been updated successfully.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-sm text-center text-gray-600 leading-relaxed">
              You can now return to the application and log in using your new password.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md border-gray-100 shadow-xl rounded-2xl">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="text-3xl font-extrabold text-gray-900">Reset Password</CardTitle>
          <CardDescription className="text-sm text-gray-500 leading-relaxed">
            Create a new password for your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="space-y-1">
                    <FormLabel className="text-xs font-bold text-gray-700 uppercase tracking-wider">New Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPass ? "text" : "password"}
                          placeholder="Enter new password"
                          className="h-11 px-3 pr-10 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:ring-1 focus:ring-[#813BF4]"
                          {...field}
                          disabled={loading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass(!showPass)}
                          className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                          tabIndex={-1}
                        >
                          {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem className="space-y-1">
                    <FormLabel className="text-xs font-bold text-gray-700 uppercase tracking-wider">Confirm Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showConfirmPass ? "text" : "password"}
                          placeholder="Confirm new password"
                          className="h-11 px-3 pr-10 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:ring-1 focus:ring-[#813BF4]"
                          {...field}
                          disabled={loading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPass(!showConfirmPass)}
                          className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                          tabIndex={-1}
                        >
                          {showConfirmPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {error && (
                <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg font-medium">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full h-11 bg-[#813BF4] hover:bg-[#6b25db] font-bold rounded-lg cursor-pointer transition-colors flex justify-center items-center gap-2" disabled={loading}>
                {loading ? "Updating..." : "Update Password"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <div className="text-[#813BF4] font-semibold animate-pulse">Loading reset page...</div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  )
}
