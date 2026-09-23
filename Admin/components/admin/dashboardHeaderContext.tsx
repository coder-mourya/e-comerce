"use client"

import React, { createContext, useContext, useState, useEffect, useRef } from "react"

interface DashboardHeaderContextType {
  title: React.ReactNode
  setTitle: (title: React.ReactNode) => void
  hasSync: boolean
  setHasSync: (has: boolean) => void
  onSyncRef: React.MutableRefObject<(() => void) | null>
  syncing: boolean
  setSyncing: (syncing: boolean) => void
  headerExtra: React.ReactNode
  setHeaderExtra: (extra: React.ReactNode) => void
}

const DashboardHeaderContext = createContext<DashboardHeaderContextType | undefined>(undefined)

export function DashboardHeaderProvider({ children }: { children: React.ReactNode }) {
  const [title, setTitle] = useState<React.ReactNode>("Dashboard")
  const [hasSync, setHasSync] = useState(false)
  const onSyncRef = useRef<(() => void) | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [headerExtra, setHeaderExtra] = useState<React.ReactNode>(null)

  return (
    <DashboardHeaderContext.Provider
      value={{
        title,
        setTitle,
        hasSync,
        setHasSync,
        onSyncRef,
        syncing,
        setSyncing,
        headerExtra,
        setHeaderExtra,
      }}
    >
      {children}
    </DashboardHeaderContext.Provider>
  )
}

export function useDashboardHeader() {
  const context = useContext(DashboardHeaderContext)
  if (!context) {
    throw new Error("useDashboardHeader must be used within a DashboardHeaderProvider")
  }
  return context
}

export function useSetDashboardHeader({
  title,
  onSync,
  syncing = false,
  headerExtra,
}: {
  title: React.ReactNode
  onSync?: () => void
  syncing?: boolean
  headerExtra?: React.ReactNode
}) {
  const { setTitle, setHasSync, onSyncRef, setSyncing, setHeaderExtra } = useDashboardHeader()

  useEffect(() => {
    setTitle(title)
  }, [title, setTitle])

  const hasCallback = !!onSync
  useEffect(() => {
    onSyncRef.current = onSync || null
    setHasSync(hasCallback)
    return () => {
      onSyncRef.current = null
      setHasSync(false)
    }
  }, [hasCallback, onSync, onSyncRef, setHasSync])

  useEffect(() => {
    setSyncing(syncing)
    return () => {
      setSyncing(false)
    }
  }, [syncing, setSyncing])

  useEffect(() => {
    setHeaderExtra(headerExtra || null)
    return () => {
      setHeaderExtra(null)
    }
  }, [headerExtra, setHeaderExtra])
}
