"use client"

import { createContext, useContext, ReactNode, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAppDispatch, useAppSelector } from "@/lib/redux/store"
import { setCredentials, updateUser, updatePermissions, logout as logoutAction } from "@/lib/redux/features/auth/authSlice"
import { useLoginMutation, useGetMeQuery, useLogoutApiMutation } from "@/lib/redux/features/auth/authApi"

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  dateOfBirth?: string
  emailVerified: boolean
  avatar?: string
  role: string
  createdAt: string
  updatedAt: string
  permissions: string[]
}

interface AuthContextType {
  isAuthenticated: boolean
  isLoading: boolean
  user: any | null
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  loadUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const { isAuthenticated, user, refreshToken } = useAppSelector((state) => state.auth)

  const [loginTrigger] = useLoginMutation()
  const [logoutTrigger] = useLogoutApiMutation()
  const { refetch, isLoading: isMeLoading, isFetching: isMeFetching } = useGetMeQuery(undefined, { skip: !isAuthenticated })

  const isLoading = isAuthenticated && (isMeLoading || isMeFetching)

  const loadUser = async () => {
    try {
      const response = await refetch().unwrap()
      if (response.success && response.data) {
        dispatch(updateUser(response.data))
        if (response.data.permissions) {
          dispatch(updatePermissions(response.data.permissions as any as string[]))
        }
      }
    } catch (error) {
      dispatch(logoutAction())
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      loadUser()
    }
  }, [isAuthenticated])

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await loginTrigger({ email, password }).unwrap()
      if (response.success && response.data) {
        dispatch(
          setCredentials({
            user: response.data.user,
            accessToken: response.data.accessToken,
            refreshToken: response.data.refreshToken,
            permissions: response.data.permissions || [],
          })
        )
        return { success: true }
      }
      return { success: false, error: response.error?.message || response.message || "Login failed" }
    } catch (error: any) {
      return { success: false, error: error?.data?.error?.message || error?.data?.message || error.message || "Login failed" }
    }
  }

  const logout = async () => {
    if (refreshToken) {
      try {
        await logoutTrigger({ refreshToken }).unwrap()
      } catch (err) {
        // ignore logout errors
      }
    }
    dispatch(logoutAction())
    router.push("/login")
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, user, login, logout, loadUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
