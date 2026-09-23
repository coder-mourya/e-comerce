import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { handleRouteError, sendSuccess } from '../../../common/responses/api-response.js';
import { authenticate } from '../../../common/middleware/auth.js';
import { getAdminPreference, updateAdminPreference } from './admin-preference.service.js';
import {
  getAdminPreferenceSchema,
  updateAdminPreferenceSchema as updateAdminPreferenceSwaggerSchema,
} from '../../../docs/website-admin-schemas.js';

const updateAdminPreferenceInputSchema = z.object({
  lastLocation: z.enum(['EXISTING_ADMIN', 'WEBSITE_ADMIN']).optional(),
  lastSelectedWebsiteId: z.string().uuid().optional().nullable(),
});

export async function adminPreferenceRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  app.get(
    '/',
    { schema: getAdminPreferenceSchema },
    async (request: any, reply) => {
      try {
        const userId = request.user.id;
        const result = await getAdminPreference(app, userId);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    },
  );

  app.put(
    '/',
    { schema: updateAdminPreferenceSwaggerSchema },
    async (request: any, reply) => {
      try {
        const userId = request.user.id;
        const body = updateAdminPreferenceInputSchema.parse(request.body);
        const result = await updateAdminPreference(
          app,
          userId,
          body.lastLocation,
          body.lastSelectedWebsiteId
        );
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    },
  );
}
