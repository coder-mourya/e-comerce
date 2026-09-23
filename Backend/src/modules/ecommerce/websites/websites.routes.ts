import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { handleRouteError, sendSuccess } from '../../../common/responses/api-response.js';
import { authenticate } from '../../../common/middleware/auth.js';
import {
  createWebsite,
  listWebsites,
  getWebsiteById,
  updateWebsite,
  upsertWebsiteSetting,
} from './websites.service.js';
import {
  createWebsiteSchema as createWebsiteInputSchema,
  updateWebsiteSchema as updateWebsiteInputSchema,
  updateWebsiteSettingSchema as updateWebsiteSettingInputSchema,
} from './websites.schemas.js';
import {
  getWebsitesSchema,
  createWebsiteSchema,
  getWebsiteByIdSchema,
  updateWebsiteSchema,
  updateWebsiteSettingSchema,
} from '../../../docs/website-admin-schemas.js';

export async function websitesRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  // List all websites
  app.get(
    '/',
    { schema: getWebsitesSchema },
    async (_request, reply) => {
      try {
        const websites = await listWebsites(app);
        return sendSuccess(reply, websites);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    },
  );

  // Create website
  app.post(
    '/',
    { schema: createWebsiteSchema },
    async (request, reply) => {
      try {
        const body = createWebsiteInputSchema.parse(request.body);
        const result = await createWebsite(app, body);
        return sendSuccess(reply, result, 201);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    },
  );

  // Get website details
  app.get(
    '/:id',
    { schema: getWebsiteByIdSchema },
    async (request, reply) => {
      try {
        const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
        const result = await getWebsiteById(app, id);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    },
  );

  // Update website
  app.put(
    '/:id',
    { schema: updateWebsiteSchema },
    async (request, reply) => {
      try {
        const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
        const body = updateWebsiteInputSchema.parse(request.body);
        const result = await updateWebsite(app, id, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    },
  );

  // Upsert website setting key-value
  app.post(
    '/:id/settings',
    { schema: updateWebsiteSettingSchema },
    async (request, reply) => {
      try {
        const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
        const body = updateWebsiteSettingInputSchema.parse(request.body);
        const result = await upsertWebsiteSetting(app, id, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    },
  );
}
