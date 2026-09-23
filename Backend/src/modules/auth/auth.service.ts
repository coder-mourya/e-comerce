import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';
import { AppError } from '../../common/errors/app-error.js';
import { env } from '../../config/env.js';
import type { JwtPayload } from '../../common/middleware/auth.js';
import type { LoginInput, ChangePasswordInput } from './auth.schemas.js';

export async function login(app: FastifyInstance, input: LoginInput) {
  const email = input.email.toLowerCase().trim();
  const password = input.password.trim();

  // Find user in database
  const user = await app.prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401);
  }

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

  // Long-lived refresh token
  const refreshToken = app.jwt.sign(
    { sub: user.id, type: 'refresh' },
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

export async function getCurrentUser(app: FastifyInstance, userId: string) {
  const user = await app.prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError('NOT_FOUND', 'User not found', 404);
  }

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

export async function refreshAccessToken(app: FastifyInstance, refreshTokenString: string) {
  try {
    const decoded = app.jwt.verify<{ sub: string; type?: string }>(refreshTokenString);
    if (!decoded || !decoded.sub) {
      throw new AppError('UNAUTHORIZED', 'Invalid or expired refresh token', 401);
    }

    const user = await app.prisma.user.findUnique({
      where: { id: decoded.sub },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new AppError('UNAUTHORIZED', 'Account not found or inactive', 401);
    }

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
      { sub: user.id, type: 'refresh' },
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
    );

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  } catch (error) {
    throw new AppError('UNAUTHORIZED', 'Invalid or expired refresh token', 401);
  }
}

export async function changePassword(
  app: FastifyInstance,
  userId: string,
  input: ChangePasswordInput
) {
  const user = await app.prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError('NOT_FOUND', 'User not found', 404);
  }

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
