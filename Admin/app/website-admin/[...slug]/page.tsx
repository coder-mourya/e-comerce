"use client";

import React, { use } from 'react';
import { WebsiteAdminUnderDevelopment } from '@/components/website-admin/WebsiteAdminUnderDevelopment';

export default function WebsiteAdminCatchAllPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const resolvedParams = use(params);
  const slugArray = resolvedParams?.slug || [];
  const moduleName = slugArray[0] || '';

  return <WebsiteAdminUnderDevelopment moduleName={moduleName} />;
}
