import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { handleRouteError, sendSuccess } from '../../../common/responses/api-response.js';
import { authenticate } from '../../../common/middleware/auth.js';
import {
  createSubadmin,
  listSubadmins,
  updateSubadminStatus,
  loginSubadmin,
} from './subadmin.service.js';
import {
  createSubadminSchema as createSubadminInputSchema,
  updateSubadminStatusSchema as updateSubadminStatusInputSchema,
  subadminLoginSchema as subadminLoginInputSchema,
} from './subadmin.schemas.js';
import {
  getSubadminsSchema,
  createSubadminSchema,
  updateSubadminStatusSchema,
  subadminLoginSchema,
} from '../../../docs/website-admin-schemas.js';

export async function subadminRoutes(app: FastifyInstance) {
  // Public subadmin login
  app.post(
    '/auth/login',
    { schema: subadminLoginSchema },
    async (request, reply) => {
      try {
        const body = subadminLoginInputSchema.parse(request.body);
        const result = await loginSubadmin(app, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    },
  );

  // Authenticated subadmin management routes
  app.register(async (protectedApp) => {
    protectedApp.addHook('preHandler', authenticate);

    // List subadmins (optionally filter by websiteId query param)
    protectedApp.get(
      '/',
      { schema: getSubadminsSchema },
      async (request, reply) => {
        try {
          const query = z.object({ websiteId: z.string().uuid().optional() }).parse(request.query);
          const result = await listSubadmins(protectedApp, query.websiteId);
          return sendSuccess(reply, result);
        } catch (error) {
          return handleRouteError(reply, error);
        }
      },
    );

    // Create subadmin
    protectedApp.post(
      '/',
      { schema: createSubadminSchema },
      async (request, reply) => {
        try {
          const body = createSubadminInputSchema.parse(request.body);
          const result = await createSubadmin(protectedApp, body);
          return sendSuccess(reply, result, 201);
        } catch (error) {
          return handleRouteError(reply, error);
        }
      },
    );

    // Update subadmin status
    protectedApp.patch(
      '/:id/status',
      { schema: updateSubadminStatusSchema },
      async (request, reply) => {
        try {
          const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
          const body = updateSubadminStatusInputSchema.parse(request.body);
          const result = await updateSubadminStatus(protectedApp, id, body);
          return sendSuccess(reply, result);
        } catch (error) {
          return handleRouteError(reply, error);
        }
      },
    );
  });
}
