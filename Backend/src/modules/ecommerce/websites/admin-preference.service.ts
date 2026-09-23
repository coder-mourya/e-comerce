import { FastifyInstance } from 'fastify';
import { EcomAdminLocation } from '@prisma/client';

export async function getAdminPreference(app: FastifyInstance, userId: string) {
  let pref = await app.prisma.websiteAdminPreference.findUnique({
    where: { userId },
  });

  const defaultWebsite = await app.prisma.website.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  const defaultWebsiteId = defaultWebsite?.id || null;

  if (!pref) {
    return {
      userId,
      lastLocation: 'EXISTING_ADMIN' as EcomAdminLocation,
      lastSelectedWebsiteId: defaultWebsiteId,
    };
  }

  if (!pref.lastSelectedWebsiteId && defaultWebsiteId) {
    return {
      ...pref,
      lastSelectedWebsiteId: defaultWebsiteId,
    };
  }

  return pref;
}

export async function updateAdminPreference(
  app: FastifyInstance,
  userId: string,
  lastLocation?: EcomAdminLocation,
  lastSelectedWebsiteId?: string | null
) {
  return app.prisma.websiteAdminPreference.upsert({
    where: { userId },
    create: {
      userId,
      lastLocation: lastLocation ?? 'EXISTING_ADMIN',
      lastSelectedWebsiteId: lastSelectedWebsiteId ?? null,
    },
    update: {
      ...(lastLocation ? { lastLocation } : {}),
      ...(lastSelectedWebsiteId !== undefined ? { lastSelectedWebsiteId } : {}),
    },
  });
}
