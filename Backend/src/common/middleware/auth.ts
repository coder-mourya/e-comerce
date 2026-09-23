import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../errors/app-error.js';

export interface JwtPayload {
  sub: string;
  email?: string;
  userType?: 'ADMIN' | 'WEBSITE_SUBADMIN' | 'WEBSITE_CUSTOMER';
  roleName?: string | null;
  websiteId?: string | null;
  permissions?: string[];
  mobileNumber?: string;
  type?: string;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload;
    user: JwtPayload;
  }
}

export async function authenticate(request: FastifyRequest, _reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch {
    throw new AppError('UNAUTHORIZED', 'Invalid or expired access token', 401);
  }

  if (request.user && request.user.sub) {
    (request.user as any).id = request.user.sub;

    if (request.user.userType === 'ADMIN' || !request.user.userType) {
      const user = await request.server.prisma.user.findUnique({
        where: { id: request.user.sub },
      });
      if (!user || user.status !== 'ACTIVE') {
        throw new AppError('UNAUTHORIZED', 'Admin account not found or inactive', 401);
      }
      return;
    }

    if (request.user.userType === 'WEBSITE_SUBADMIN') {
      const subadmin = await request.server.prisma.websiteSubadmin.findUnique({
        where: { id: request.user.sub },
        include: { website: true },
      });
      if (!subadmin || subadmin.status !== 'ACTIVE') {
        throw new AppError('UNAUTHORIZED', 'Subadmin account not found or inactive', 401);
      }
      return;
    }

    if (request.user.userType === 'WEBSITE_CUSTOMER') {
      const customer = await request.server.prisma.websiteCustomer.findUnique({
        where: { id: request.user.sub },
      });
      if (!customer || customer.status !== 'ACTIVE') {
        throw new AppError('UNAUTHORIZED', 'Customer account not found or inactive', 401);
      }
      return;
    }
  }
}

export function authorize(...requiredPermissions: string[]) {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    if (!request.user) {
      throw new AppError('UNAUTHORIZED', 'Authentication required', 401);
    }

    if (request.user.userType === 'ADMIN' || request.user.userType === 'WEBSITE_SUBADMIN') {
      return;
    }

    if (requiredPermissions.length === 0) {
      return;
    }

    const userPermissions = new Set(request.user.permissions || []);
    const hasPermission = requiredPermissions.some((reqPerm) => userPermissions.has(reqPerm));

    if (!hasPermission) {
      throw new AppError('FORBIDDEN', 'Insufficient permissions', 403);
    }
  };
}

