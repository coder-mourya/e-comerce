import { FastifyInstance } from 'fastify';
import { AppError } from '../../../common/errors/app-error.js';
import { CreateWebsiteInput, UpdateWebsiteInput, UpdateWebsiteSettingInput } from './websites.schemas.js';

export async function createWebsite(app: FastifyInstance, input: CreateWebsiteInput) {
  const existingCode = await app.prisma.website.findUnique({
    where: { code: input.code },
  });

  if (existingCode) {
    throw new AppError('CONFLICT', `Website with code '${input.code}' already exists`, 409);
  }

  if (input.domain) {
    const existingDomain = await app.prisma.website.findUnique({
      where: { domain: input.domain },
    });
    if (existingDomain) {
      throw new AppError('CONFLICT', `Website with domain '${input.domain}' already exists`, 409);
    }
  }

  return app.prisma.website.create({
    data: {
      name: input.name,
      code: input.code,
      domain: input.domain,
      status: input.status,
      logoUrl: input.logoUrl,
      supportEmail: input.supportEmail,
      supportPhone: input.supportPhone,
      currency: input.currency ?? 'INR',
    },
    include: {
      settings: true,
    },
  });
}

export async function getOrCreateDefaultWebsite(app: FastifyInstance) {
  let website = await app.prisma.website.findFirst({
    orderBy: { createdAt: 'asc' },
    include: {
      settings: true,
      _count: {
        select: {
          subadmins: true,
          customers: true,
          products: true,
          orders: true,
        },
      },
    },
  });

  if (!website) {
    website = await app.prisma.website.create({
      data: {
        name: 'Dental Store India',
        code: 'dental-in',
        status: 'ACTIVE',
        currency: 'INR',
      },
      include: {
        settings: true,
        _count: {
          select: {
            subadmins: true,
            customers: true,
            products: true,
            orders: true,
          },
        },
      },
    });
  }

  return website;
}

export async function listWebsites(app: FastifyInstance) {
  let websites = await app.prisma.website.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      settings: true,
      _count: {
        select: {
          subadmins: true,
          customers: true,
          products: true,
          orders: true,
        },
      },
    },
  });

  if (websites.length === 0) {
    const defaultSite = await getOrCreateDefaultWebsite(app);
    websites = [defaultSite];
  }

  return websites;
}

export async function getWebsiteById(app: FastifyInstance, id: string) {
  const website = await app.prisma.website.findUnique({
    where: { id },
    include: {
      settings: true,
      subadmins: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
        },
      },
      _count: {
        select: {
          customers: true,
          products: true,
          orders: true,
        },
      },
    },
  });

  if (!website) {
    throw new AppError('NOT_FOUND', `Website not found with ID '${id}'`, 404);
  }

  return website;
}

export async function updateWebsite(app: FastifyInstance, id: string, input: UpdateWebsiteInput) {
  await getWebsiteById(app, id);

  if (input.code) {
    const existingCode = await app.prisma.website.findFirst({
      where: { code: input.code, NOT: { id } },
    });
    if (existingCode) {
      throw new AppError('CONFLICT', `Website with code '${input.code}' already exists`, 409);
    }
  }

  if (input.domain) {
    const existingDomain = await app.prisma.website.findFirst({
      where: { domain: input.domain, NOT: { id } },
    });
    if (existingDomain) {
      throw new AppError('CONFLICT', `Website with domain '${input.domain}' already exists`, 409);
    }
  }

  return app.prisma.website.update({
    where: { id },
    data: input,
    include: {
      settings: true,
    },
  });
}

export async function upsertWebsiteSetting(
  app: FastifyInstance,
  websiteId: string,
  input: UpdateWebsiteSettingInput
) {
  await getWebsiteById(app, websiteId);

  return app.prisma.websiteSetting.upsert({
    where: {
      websiteId_key: {
        websiteId,
        key: input.key,
      },
    },
    create: {
      websiteId,
      key: input.key,
      value: input.value,
    },
    update: {
      value: input.value,
    },
  });
}
