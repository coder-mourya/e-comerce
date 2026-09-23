import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';
import { AppError } from '../../../common/errors/app-error.js';
import type { JwtPayload } from '../../../common/middleware/auth.js';
import { EmailService } from '../../../email/services/email.service.js';
import { CreateSubadminInput, SubadminLoginInput, UpdateSubadminStatusInput } from './subadmin.schemas.js';

export async function createSubadmin(app: FastifyInstance, input: CreateSubadminInput) {
  const website = await app.prisma.website.findUnique({
    where: { id: input.websiteId },
  });

  if (!website) {
    throw new AppError('NOT_FOUND', `Website not found with ID '${input.websiteId}'`, 404);
  }

  const existingSubadmin = await app.prisma.websiteSubadmin.findUnique({
    where: {
      websiteId_email: {
        websiteId: input.websiteId,
        email: input.email.toLowerCase(),
      },
    },
  });

  if (existingSubadmin) {
    throw new AppError('CONFLICT', `Subadmin with email '${input.email}' already exists for this website`, 409);
  }

  // Generate temporary password
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  const temporaryPassword = `Sub@${randomDigits}!9`;
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);

  const subadmin = await app.prisma.websiteSubadmin.create({
    data: {
      websiteId: input.websiteId,
      name: input.name,
      email: input.email.toLowerCase().trim(),
      phone: input.phone ? input.phone.trim() : null,
      passwordHash,
      status: 'ACTIVE',
    },
    include: {
      website: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
    },
  });

  // Send credentials email asynchronously in background
  EmailService.sendSubadminCreatedEmail(subadmin.email, {
    name: subadmin.name,
    email: subadmin.email,
    temporaryPassword,
    websiteName: subadmin.website.name,
  }).catch((err: any) => {
    console.error('[EMAIL ERROR] Failed to send subadmin credentials email:', err);
  });

  return {
    subadmin: {
      id: subadmin.id,
      websiteId: subadmin.websiteId,
      websiteName: subadmin.website.name,
      name: subadmin.name,
      email: subadmin.email,
      phone: subadmin.phone,
      status: subadmin.status,
      createdAt: subadmin.createdAt,
    },
    temporaryPassword,
  };
}

export async function listSubadmins(app: FastifyInstance, websiteId?: string) {
  return app.prisma.websiteSubadmin.findMany({
    where: websiteId ? { websiteId } : undefined,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      websiteId: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      website: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
    },
  });
}

export async function updateSubadminStatus(
  app: FastifyInstance,
  subadminId: string,
  input: UpdateSubadminStatusInput
) {
  const subadmin = await app.prisma.websiteSubadmin.findUnique({
    where: { id: subadminId },
  });

  if (!subadmin) {
    throw new AppError('NOT_FOUND', `Subadmin not found with ID '${subadminId}'`, 404);
  }

  return app.prisma.websiteSubadmin.update({
    where: { id: subadminId },
    data: { status: input.status },
    select: {
      id: true,
      websiteId: true,
      name: true,
      email: true,
      status: true,
      updatedAt: true,
    },
  });
}

export async function loginSubadmin(app: FastifyInstance, input: SubadminLoginInput) {
  const email = input.email.toLowerCase().trim();
  const password = input.password.trim();

  const subadmin = await app.prisma.websiteSubadmin.findFirst({
    where: {
      email,
      ...(input.websiteId ? { websiteId: input.websiteId } : {}),
    },
    include: {
      website: true,
    },
  });

  if (!subadmin) {
    throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401);
  }

  if (subadmin.status !== 'ACTIVE') {
    throw new AppError('UNAUTHORIZED', 'Your subadmin account is inactive or suspended', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, subadmin.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401);
  }

  await app.prisma.websiteSubadmin.update({
    where: { id: subadmin.id },
    data: { lastLoginAt: new Date() },
  });

  const tokenPayload: JwtPayload = {
    sub: subadmin.id,
    email: subadmin.email,
    userType: 'WEBSITE_SUBADMIN',
    websiteId: subadmin.websiteId,
    permissions: ['website_admin.full'],
  };

  const accessToken = app.jwt.sign(tokenPayload, { expiresIn: '1d' });

  return {
    user: {
      id: subadmin.id,
      name: subadmin.name,
      email: subadmin.email,
      phone: subadmin.phone,
      userType: 'WEBSITE_SUBADMIN',
      websiteId: subadmin.websiteId,
      websiteName: subadmin.website.name,
      websiteCode: subadmin.website.code,
    },
    tokens: {
      accessToken,
    },
  };
}
