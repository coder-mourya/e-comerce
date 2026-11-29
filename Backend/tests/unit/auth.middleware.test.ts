import { describe, it, expect, vi } from 'vitest';
import { authenticate, authorize } from '../../src/common/middleware/auth.js';
import { AppError } from '../../src/common/errors/app-error.js';

describe('Auth Middleware', () => {
  describe('authenticate', () => {
    it('throws UNAUTHORIZED AppError when jwtVerify fails', async () => {
      const mockRequest = {
        jwtVerify: vi.fn().mockRejectedValue(new Error('Invalid token')),
      } as any;
      const mockReply = {} as any;

      await expect(authenticate(mockRequest, mockReply)).rejects.toThrow(AppError);
      await expect(authenticate(mockRequest, mockReply)).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        statusCode: 401,
      });
    });

    it('verifies active status for ADMIN user type', async () => {
      const mockRequest = {
        jwtVerify: vi.fn().mockResolvedValue(undefined),
        user: { sub: 'admin-123', userType: 'ADMIN' },
        server: {
          prisma: {
            user: {
              findUnique: vi.fn().mockResolvedValue({ id: 'admin-123', status: 'ACTIVE' }),
            },
          },
        },
      } as any;
      const mockReply = {} as any;

      await expect(authenticate(mockRequest, mockReply)).resolves.toBeUndefined();
      expect(mockRequest.user.id).toBe('admin-123');
    });

    it('throws UNAUTHORIZED when ADMIN user is inactive or missing', async () => {
      const mockRequest = {
        jwtVerify: vi.fn().mockResolvedValue(undefined),
        user: { sub: 'admin-inactive', userType: 'ADMIN' },
        server: {
          prisma: {
            user: {
              findUnique: vi.fn().mockResolvedValue({ id: 'admin-inactive', status: 'INACTIVE' }),
            },
          },
        },
      } as any;
      const mockReply = {} as any;

      await expect(authenticate(mockRequest, mockReply)).rejects.toThrow(
        'Admin account not found or inactive',
      );
    });

    it('verifies active status for WEBSITE_CUSTOMER user type', async () => {
      const mockRequest = {
        jwtVerify: vi.fn().mockResolvedValue(undefined),
        user: { sub: 'cust-123', userType: 'WEBSITE_CUSTOMER' },
        server: {
          prisma: {
            websiteCustomer: {
              findUnique: vi.fn().mockResolvedValue({ id: 'cust-123', status: 'ACTIVE' }),
            },
          },
        },
      } as any;
      const mockReply = {} as any;

      await expect(authenticate(mockRequest, mockReply)).resolves.toBeUndefined();
      expect(mockRequest.user.id).toBe('cust-123');
    });

    it('verifies active status for WEBSITE_SUBADMIN user type', async () => {
      const mockRequest = {
        jwtVerify: vi.fn().mockResolvedValue(undefined),
        user: { sub: 'subadmin-123', userType: 'WEBSITE_SUBADMIN' },
        server: {
          prisma: {
            websiteSubadmin: {
              findUnique: vi.fn().mockResolvedValue({ id: 'subadmin-123', status: 'ACTIVE' }),
            },
          },
        },
      } as any;
      const mockReply = {} as any;

      await expect(authenticate(mockRequest, mockReply)).resolves.toBeUndefined();
    });
  });

  describe('authorize', () => {
    it('throws UNAUTHORIZED if user is missing', async () => {
      const guard = authorize('read:orders');
      const mockRequest = { user: null } as any;
      const mockReply = {} as any;

      await expect(guard(mockRequest, mockReply)).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        statusCode: 401,
      });
    });

    it('bypasses permission checks for ADMIN or WEBSITE_SUBADMIN', async () => {
      const guard = authorize('manage:websites');
      const adminReq = { user: { userType: 'ADMIN' } } as any;
      const subadminReq = { user: { userType: 'WEBSITE_SUBADMIN' } } as any;
      const mockReply = {} as any;

      await expect(guard(adminReq, mockReply)).resolves.toBeUndefined();
      await expect(guard(subadminReq, mockReply)).resolves.toBeUndefined();
    });

    it('allows user with matching permissions', async () => {
      const guard = authorize('order:view', 'order:edit');
      const req = {
        user: {
          userType: 'OPERATOR',
          permissions: ['order:view'],
        },
      } as any;
      const mockReply = {} as any;

      await expect(guard(req, mockReply)).resolves.toBeUndefined();
    });

    it('throws FORBIDDEN if user lacks required permission', async () => {
      const guard = authorize('order:edit');
      const req = {
        user: {
          userType: 'OPERATOR',
          permissions: ['order:view'],
        },
      } as any;
      const mockReply = {} as any;

      await expect(guard(req, mockReply)).rejects.toMatchObject({
        code: 'FORBIDDEN',
        statusCode: 403,
      });
    });
  });
});
