"use client"

// Force reload WebSocketProvider
import React, { useEffect, useRef } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/redux/store"
import { measurementsApi } from "@/lib/redux/features/measurements/measurementsApi"

const getWsUrl = () => {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';
  const wsProto = baseUrl.startsWith('https') ? 'wss://' : 'ws://';
  const cleanUrl = baseUrl.replace(/^https?:\/\//, '');
  return `${wsProto}${cleanUrl}/ws`;
};

export function WebSocketProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch()
  const { accessToken, isAuthenticated } = useAppSelector((state) => state.auth)
  const socketRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const token = accessToken || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);

    if (!isAuthenticated && !token) {
      if (socketRef.current) {
        socketRef.current.close()
        socketRef.current = null
      }
      return
    }

    const connect = () => {
      const activeToken = token;
      if (!activeToken) return;

      const wsUrl = getWsUrl()
      console.log("Connecting to WebSocket:", wsUrl)
      const socket = new WebSocket(`${wsUrl}?token=${activeToken}`)

      socketRef.current = socket

      socket.onopen = () => {
        console.log("WebSocket connected successfully")
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current)
          reconnectTimeoutRef.current = null
        }
        // Force invalidation of Order tag to catch up on any missed updates during disconnect/initial load
        dispatch(measurementsApi.util.invalidateTags(['Order']))
      }

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          console.log("WebSocket event received:", data)

          if (data.event === 'ORDER_UPDATED') {
            const { orderId } = data.payload
            if (orderId) {
              // Target invalidation for this specific order
              dispatch(measurementsApi.util.invalidateTags([{ type: 'Order', id: orderId }]))
            } else {
              // Fallback: invalidate all orders
              dispatch(measurementsApi.util.invalidateTags(['Order']))
            }
          } else if (data.event === 'ELIGIBLE_EMPLOYEES_UPDATED') {
            // Invalidate eligible employees (which maps to Order tag id or global Order tag)
            dispatch(measurementsApi.util.invalidateTags(['Order']))
          }
        } catch (err) {
          console.error("Failed to process socket message:", err)
        }
      }

      socket.onclose = (event) => {
        if (event.reason) {
          console.warn("WebSocket disconnected:", event.reason)
        }
        socketRef.current = null

        // Try to reconnect in 5 seconds
        if (!reconnectTimeoutRef.current && (isAuthenticated || !!activeToken)) {
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectTimeoutRef.current = null
            connect()
          }, 5000)
        }
      }

      socket.onerror = () => {
        // Handle socket error gracefully via onclose handler
        if (socket.readyState === WebSocket.OPEN) {
          socket.close()
        }
      }
    }

    connect()

    return () => {
      if (socketRef.current) {
        socketRef.current.close()
        socketRef.current = null
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
    }
  }, [isAuthenticated, accessToken, dispatch])

  return <>{children}</>
}
