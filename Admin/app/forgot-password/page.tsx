"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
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

const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address").toLowerCase().trim(),
})

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>

export default function ForgotPasswordPage() {
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string>("")
  const [loading, setLoading] = useState(false)

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  })

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setError("")
    setLoading(true)
    try {
      const response = await api.post("/auth/forgot-password", {
        email: data.email,
      })

      if ((response as any).success || response.status === "success" || response.message) {
        setSuccess(true)
      } else {
        setError("Failed to process request. Please try again.")
      }
    } catch (err: any) {
      // Always show success to prevent email enumeration, but log error internally
      setSuccess(true)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <Card className="w-full max-w-md border-gray-100 shadow-xl rounded-2xl">
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 text-[#813BF4]">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 19v-8.93a2 2 0 01.89-1.664l8-5.333a2 2 0 012.22 0l8 5.333A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-1.14.76a2 2 0 01-2.22 0l-1.14-.76" />
              </svg>
            </div>
            <CardTitle className="text-2xl font-extrabold text-gray-900">Check Your Email</CardTitle>
            <CardDescription className="text-sm text-gray-500">
              If an account exists with this email, a password reset link has been sent.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-sm text-center text-gray-600 leading-relaxed">
              Please check your email inbox and click the password reset link to create a new password. The link will expire in 1 hour.
            </p>
            <Link href="/login" className="block w-full">
              <Button className="w-full h-11 bg-[#813BF4] hover:bg-[#6b25db] font-bold rounded-lg cursor-pointer">
                Back to Login
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md border-gray-100 shadow-xl rounded-2xl">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="text-3xl font-extrabold text-gray-900">Forgot Password</CardTitle>
          <CardDescription className="text-sm text-gray-500 leading-relaxed">
            Enter your email address and we will send you a secure link to reset your password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="space-y-1">
                    <FormLabel className="text-xs font-bold text-gray-700 uppercase tracking-wider">Email Address</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="ex. name@domain.com"
                        className="h-11 px-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:ring-1 focus:ring-[#813BF4]"
                        {...field}
                        disabled={loading}
                      />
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
              <Button type="submit" className="w-full h-11 bg-[#813BF4] hover:bg-[#6b25db] font-bold rounded-lg cursor-pointer transition-colors" disabled={loading}>
                {loading ? "Sending..." : "Send Reset Link"}
              </Button>
              <div className="text-center text-sm pt-2">
                <Link href="/login" className="text-[#813BF4] hover:underline font-semibold">
                  Back to Login
                </Link>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
