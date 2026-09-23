"use client"

import { Provider } from "react-redux"
import { PersistGate } from "redux-persist/integration/react"
import { store, persistor } from "@/lib/redux/store"
import { Toaster } from "sonner"
import { AuthProvider } from "@/lib/auth-context"
import { WebSocketProvider } from "./WebSocketProvider"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <AuthProvider>
          <WebSocketProvider>
            {children}
            <Toaster position="top-right" richColors />
          </WebSocketProvider>
        </AuthProvider>
      </PersistGate>
    </Provider>
  )
}
