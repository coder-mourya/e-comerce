"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { websiteAdminApi, Website } from '@/lib/api/websiteAdmin';
import { usePermission } from '@/hooks/usePermission';

interface WebsiteContextType {
  activeLocation: 'EXISTING_ADMIN' | 'WEBSITE_ADMIN';
  websites: Website[];
  activeWebsite: Website | null;
  loading: boolean;
  switchLocation: (location: 'EXISTING_ADMIN' | 'WEBSITE_ADMIN') => Promise<void>;
  selectWebsite: (websiteId: string) => Promise<void>;
  refreshWebsites: () => Promise<void>;
}

const WebsiteContext = createContext<WebsiteContextType | undefined>(undefined);

export function WebsiteProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = usePermission();
  const [activeLocation, setActiveLocation] = useState<'EXISTING_ADMIN' | 'WEBSITE_ADMIN'>('WEBSITE_ADMIN');
  const [websites, setWebsites] = useState<Website[]>([]);
  const [activeWebsite, setActiveWebsite] = useState<Website | null>(null);
  const [loading, setLoading] = useState(true);

  const isSubadmin = user?.userType === 'WEBSITE_SUBADMIN' || (user as any)?.isSubadmin;

  const refreshWebsites = useCallback(async () => {
    try {
      if (!isAuthenticated) return;
      const list = await websiteAdminApi.getWebsites();
      setWebsites(list);

      // Restore active website selection
      const userWebsiteId = (user as any)?.websiteId;
      const savedWebsiteId = userWebsiteId || localStorage.getItem('active_website_id');
      if (savedWebsiteId) {
        const found = list.find((w) => w.id === savedWebsiteId);
        if (found) {
          setActiveWebsite(found);
          return;
        }
      }

      if (list.length > 0) {
        setActiveWebsite(list[0]);
        localStorage.setItem('active_website_id', list[0].id);
      }
    } catch (err) {
      console.error('Failed to load websites:', err);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let isMounted = true;
    async function init() {
      if (!isAuthenticated) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setActiveLocation('WEBSITE_ADMIN');
        if (typeof window !== 'undefined') {
          localStorage.setItem('active_location', 'WEBSITE_ADMIN');
        }
        if (!isSubadmin) {
          websiteAdminApi.updateAdminPreference({ lastLocation: 'WEBSITE_ADMIN' }).catch(() => {});
        }

        const list = await websiteAdminApi.getWebsites();
        if (isMounted) {
          setWebsites(list);

          const userWebsiteId = (user as any)?.websiteId;
          const savedWebsiteId = userWebsiteId || localStorage.getItem('active_website_id');
          if (savedWebsiteId) {
            const found = list.find((w) => w.id === savedWebsiteId);
            if (found) {
              setActiveWebsite(found);
            } else if (list.length > 0) {
              setActiveWebsite(list[0]);
              localStorage.setItem('active_website_id', list[0].id);
            }
          } else if (list.length > 0) {
            setActiveWebsite(list[0]);
            localStorage.setItem('active_website_id', list[0].id);
          }
        }
      } catch (err) {
        console.error('WebsiteContext init error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    init();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, isSubadmin]);

  const switchLocation = async (location: 'EXISTING_ADMIN' | 'WEBSITE_ADMIN') => {
    if (isSubadmin && location === 'EXISTING_ADMIN') {
      return; // Subadmins cannot switch to existing admin
    }
    setActiveLocation(location);
    if (typeof window !== 'undefined') {
      localStorage.setItem('active_location', location);
    }
    try {
      await websiteAdminApi.updateAdminPreference({
        lastLocation: location,
        lastSelectedWebsiteId: activeWebsite?.id || null,
      });
    } catch (e) {
      console.error('Failed to update admin location preference:', e);
    }
  };

  const selectWebsite = async (websiteId: string) => {
    const found = websites.find((w) => w.id === websiteId);
    if (found) {
      setActiveWebsite(found);
      localStorage.setItem('active_website_id', found.id);
      try {
        await websiteAdminApi.updateAdminPreference({
          lastLocation: activeLocation,
          lastSelectedWebsiteId: found.id,
        });
      } catch (e) {
        // ignore
      }
    }
  };

  return (
    <WebsiteContext.Provider
      value={{
        activeLocation,
        websites,
        activeWebsite,
        loading,
        switchLocation,
        selectWebsite,
        refreshWebsites,
      }}
    >
      {children}
    </WebsiteContext.Provider>
  );
}

export function useWebsiteContext() {
  const context = useContext(WebsiteContext);
  if (!context) {
    throw new Error('useWebsiteContext must be used within a WebsiteProvider');
  }
  return context;
}
