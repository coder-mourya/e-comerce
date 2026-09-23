import type { FastifyInstance } from 'fastify';
import { sendSuccess, handleRouteError } from '../../common/responses/api-response.js';
import { authenticate } from '../../common/middleware/auth.js';
import {
  loginSchema,
  refreshTokenSchema,
  changePasswordSchema,
} from './auth.schemas.js';
import {
  login,
  getCurrentUser,
  refreshAccessToken,
  changePassword,
} from './auth.service.js';
import {
  adminLoginSwaggerSchema,
  adminRefreshSwaggerSchema,
  adminLogoutSwaggerSchema,
} from '../../docs/auth-schemas.js';

export async function authRoutes(app: FastifyInstance) {
  // Public Login
  app.post('/login', { schema: adminLoginSwaggerSchema }, async (request, reply) => {
    try {
      const body = loginSchema.parse(request.body);
      const result = await login(app, body);
      return sendSuccess(reply, result);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  // Refresh Token
  app.post('/refresh', { schema: adminRefreshSwaggerSchema }, async (request, reply) => {
    try {
      const body = refreshTokenSchema.parse(request.body);
      const result = await refreshAccessToken(app, body.refreshToken);
      return sendSuccess(reply, result);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  // Logout
  app.post('/logout', { schema: adminLogoutSwaggerSchema }, async (_request, reply) => {
    return sendSuccess(reply, { success: true, loggedOut: true });
  });

  // Authenticated routes
  app.register(async (protectedApp) => {
    protectedApp.addHook('preHandler', authenticate);

    // Get Current User Profile (/api/v1/auth/me)
    protectedApp.get('/me', async (request: any, reply) => {
      try {
        const userId = request.user.id;
        const result = await getCurrentUser(protectedApp, userId);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    });

    // Change Password
    protectedApp.put('/change-password', async (request: any, reply) => {
      try {
        const userId = request.user.id;
        const body = changePasswordSchema.parse(request.body);
        const result = await changePassword(protectedApp, userId, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    });
  });
}
