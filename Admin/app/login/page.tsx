"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useLoginMutation } from "@/lib/redux/features/auth/authApi"
import { useAppDispatch, useAppSelector } from "@/lib/redux/store"
import { setCredentials } from "@/lib/redux/features/auth/authSlice"
import { websiteAdminApi } from "@/lib/api/websiteAdmin"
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

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const auth = useAppSelector((state) => state.auth)
  const isAuthenticated = auth.isAuthenticated
  const user = auth.user
  const permissions = auth.permissions || []
  const [login, { isLoading }] = useLoginMutation()
  const [error, setError] = useState<string>("")
  const [success, setSuccess] = useState<string>("")
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      if (params.get("inactive") === "true") {
        const type = params.get("type")
        if (type === "distributor") {
          setError("Your distributor account has been deactivated. Please contact your administrator.")
        } else {
          setError("Your account has been deactivated. Please contact your administrator.")
        }
      }
      if (params.get("password_changed") === "true") {
        setSuccess("Your password has been changed successfully. Please log in again using your new password.")
      }
    }
  }, [])

  const handleRedirect = async (userType: string, perms: string[]) => {
    if (userType === 'WEBSITE_SUBADMIN') {
      router.push('/website-admin');
      return;
    }

    if (userType === 'ADMIN') {
      const savedLocation = typeof window !== 'undefined' ? localStorage.getItem('active_location') : null;
      if (savedLocation === 'WEBSITE_ADMIN') {
        router.push('/website-admin');
        return;
      }
      try {
        const pref = await websiteAdminApi.getAdminPreference();
        if (pref?.lastLocation === 'WEBSITE_ADMIN') {
          if (typeof window !== 'undefined') localStorage.setItem('active_location', 'WEBSITE_ADMIN');
          router.push('/website-admin');
          return;
        }
      } catch (e) {
        // fallback
      }
      router.push('/dashboard');
      return;
    }

    const hasPerm = (requiredPermission: string): boolean => {
      if (perms.includes(requiredPermission)) return true;
      const parts = requiredPermission.split('.');
      if (parts.length > 0) {
        const moduleName = parts[0];
        if (perms.includes(`${moduleName}.full_access`)) return true;
      }
      return false;
    };

    const routes = [
      { perm: 'dashboard.view', path: '/dashboard' },
      { perm: 'users.view', path: '/dashboard/team' },
      { perm: 'roles.view', path: '/dashboard/roles' },
      { perm: 'distributors.view', path: '/dashboard/distributors' },
      { perm: 'measurements.view', path: '/dashboard/measurements' },
      { perm: 'products.view', path: '/dashboard/products' },
      { perm: 'reports.view', path: '/dashboard/reports' },
      { perm: 'fields.view', path: '/dashboard/fields' },
    ];

    for (const route of routes) {
      if (hasPerm(route.perm)) {
        router.push(route.path);
        return;
      }
    }

    router.push('/dashboard');
  };

  useEffect(() => {
    if (isAuthenticated && user) {
      handleRedirect(user.userType, permissions);
    }
  }, [isAuthenticated, user, permissions]);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  const onSubmit = async (data: LoginFormValues) => {
    setError("")
    setSuccess("")
    try {
      const response = await login(data).unwrap()
      if (response.success && response.data) {
        const userObj = response.data.user
        const userPermissions = response.data.permissions || []
        dispatch(
          setCredentials({
            user: userObj,
            accessToken: response.data.accessToken,
            refreshToken: response.data.refreshToken,
            permissions: userPermissions,
          })
        )
        await handleRedirect(userObj.userType, userPermissions);
      } else {
        setError(response.error?.message || response.message || "Invalid email or password")
      }
    } catch (err: any) {
      setError(err?.data?.error?.message || err?.data?.message || err?.message || "An error occurred during login")
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold">Login</CardTitle>
          <CardDescription>
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="your@email.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <div className="relative flex items-center">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          className="pr-10 w-full"
                          {...field}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {error && (
                <div className="text-sm text-destructive">{error}</div>
              )}
              {success && (
                <div className="text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-lg p-3">
                  {success}
                </div>
              )}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign In"}
              </Button>
              <div className="text-center text-sm">
                <Link href="/forgot-password" className="text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
