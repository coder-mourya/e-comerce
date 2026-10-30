import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';
import { AppError } from '../../common/errors/app-error.js';
import { env } from '../../config/env.js';
import type { JwtPayload } from '../../common/middleware/auth.js';
import type { LoginInput, ChangePasswordInput } from './auth.schemas.js';

export async function login(app: FastifyInstance, input: LoginInput) {
  const email = input.email.toLowerCase().trim();
  const password = input.password.trim();

  // 1. Check in User table (Platform Admin)
  const user = await app.prisma.user.findUnique({
    where: { email },
  });

  if (user) {
    if (user.status !== 'ACTIVE') {
      throw new AppError('UNAUTHORIZED', 'Account is deactivated or suspended. Please contact administrator.', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401);
    }

    const tokenPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      userType: 'ADMIN',
      roleName: 'SUPER_ADMIN',
      permissions: ['admin:all', 'website_admin.full'],
    };

    const accessToken = app.jwt.sign(tokenPayload, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    });

    const refreshToken = app.jwt.sign(
      { sub: user.id, type: 'refresh', userType: 'ADMIN' },
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
    );

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        status: user.status,
        userType: 'ADMIN',
        role: 'ADMIN',
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      accessToken,
      refreshToken,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      permissions: ['admin:all', 'website_admin.full'],
    };
  }

  // 2. Check in WebsiteSubadmin table (Store Subadmin)
  const subadmin = await app.prisma.websiteSubadmin.findFirst({
    where: { email },
    include: { website: true },
  });

  if (subadmin) {
    if (subadmin.status !== 'ACTIVE') {
      throw new AppError('UNAUTHORIZED', 'Subadmin account is deactivated or suspended. Please contact administrator.', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, subadmin.passwordHash);
    if (!isPasswordValid) {
      throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401);
    }

    // Update lastLoginAt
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

    const accessToken = app.jwt.sign(tokenPayload, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    });

    const refreshToken = app.jwt.sign(
      { sub: subadmin.id, type: 'refresh', userType: 'WEBSITE_SUBADMIN' },
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
    );

    return {
      user: {
        id: subadmin.id,
        name: subadmin.name,
        email: subadmin.email,
        phone: subadmin.phone,
        status: subadmin.status,
        userType: 'WEBSITE_SUBADMIN',
        role: 'WEBSITE_SUBADMIN',
        websiteId: subadmin.websiteId,
        websiteName: subadmin.website?.name,
        websiteCode: subadmin.website?.code,
        createdAt: subadmin.createdAt,
        updatedAt: subadmin.updatedAt,
      },
      accessToken,
      refreshToken,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      permissions: ['website_admin.full'],
    };
  }

  throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401);
}

export async function getCurrentUser(app: FastifyInstance, userId: string) {
  // 1. Try User
  const user = await app.prisma.user.findUnique({
    where: { id: userId },
  });

  if (user) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      status: user.status,
      userType: 'ADMIN',
      role: 'ADMIN',
      permissions: ['admin:all', 'website_admin.full'],
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  // 2. Try WebsiteSubadmin
  const subadmin = await app.prisma.websiteSubadmin.findUnique({
    where: { id: userId },
    include: { website: true },
  });

  if (subadmin) {
    return {
      id: subadmin.id,
      name: subadmin.name,
      email: subadmin.email,
      phone: subadmin.phone,
      status: subadmin.status,
      userType: 'WEBSITE_SUBADMIN',
      role: 'WEBSITE_SUBADMIN',
      websiteId: subadmin.websiteId,
      websiteName: subadmin.website?.name,
      websiteCode: subadmin.website?.code,
      permissions: ['website_admin.full'],
      createdAt: subadmin.createdAt,
      updatedAt: subadmin.updatedAt,
    };
  }

  throw new AppError('NOT_FOUND', 'User not found', 404);
}

export async function refreshAccessToken(app: FastifyInstance, refreshTokenString: string) {
  try {
    const decoded = app.jwt.verify<{ sub: string; type?: string; userType?: string }>(refreshTokenString);
    if (!decoded || !decoded.sub) {
      throw new AppError('UNAUTHORIZED', 'Invalid or expired refresh token', 401);
    }

    // 1. Check User
    const user = await app.prisma.user.findUnique({
      where: { id: decoded.sub },
    });

    if (user && user.status === 'ACTIVE') {
      const tokenPayload: JwtPayload = {
        sub: user.id,
        email: user.email,
        userType: 'ADMIN',
        roleName: 'SUPER_ADMIN',
        permissions: ['admin:all', 'website_admin.full'],
      };

      const newAccessToken = app.jwt.sign(tokenPayload, {
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      });

      const newRefreshToken = app.jwt.sign(
        { sub: user.id, type: 'refresh', userType: 'ADMIN' },
        { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
      );

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    }

    // 2. Check WebsiteSubadmin
    const subadmin = await app.prisma.websiteSubadmin.findUnique({
      where: { id: decoded.sub },
    });

    if (subadmin && subadmin.status === 'ACTIVE') {
      const tokenPayload: JwtPayload = {
        sub: subadmin.id,
        email: subadmin.email,
        userType: 'WEBSITE_SUBADMIN',
        websiteId: subadmin.websiteId,
        permissions: ['website_admin.full'],
      };

      const newAccessToken = app.jwt.sign(tokenPayload, {
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      });

      const newRefreshToken = app.jwt.sign(
        { sub: subadmin.id, type: 'refresh', userType: 'WEBSITE_SUBADMIN' },
        { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
      );

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    }

    throw new AppError('UNAUTHORIZED', 'Account not found or inactive', 401);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('UNAUTHORIZED', 'Invalid or expired refresh token', 401);
  }
}

export async function changePassword(
  app: FastifyInstance,
  userId: string,
  input: ChangePasswordInput
) {
  // 1. Try User
  const user = await app.prisma.user.findUnique({
    where: { id: userId },
  });

  if (user) {
    const isCurrentValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      throw new AppError('BAD_REQUEST', 'Current password is incorrect', 400);
    }

    const newHash = await bcrypt.hash(input.newPassword, 12);
    await app.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    return { success: true, message: 'Password changed successfully' };
  }

  // 2. Try WebsiteSubadmin
  const subadmin = await app.prisma.websiteSubadmin.findUnique({
    where: { id: userId },
  });

  if (subadmin) {
    const isCurrentValid = await bcrypt.compare(input.currentPassword, subadmin.passwordHash);
    if (!isCurrentValid) {
      throw new AppError('BAD_REQUEST', 'Current password is incorrect', 400);
    }

    const newHash = await bcrypt.hash(input.newPassword, 10);
    await app.prisma.websiteSubadmin.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    return { success: true, message: 'Password changed successfully' };
  }

  throw new AppError('NOT_FOUND', 'User not found', 404);
}
