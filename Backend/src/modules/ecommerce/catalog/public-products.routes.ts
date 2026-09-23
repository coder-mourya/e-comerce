import type { FastifyInstance } from 'fastify';
import { handleRouteError, sendSuccess } from '../../../common/responses/api-response.js';
import { publicProductQuerySchema } from './products.schemas.js';
import { getPublicProducts, getPublicProductBySlug } from './products.service.js';
import {
  getPublicProductsSchema,
  getPublicProductBySlugSchema,
} from '../../../docs/website-admin-schemas.js';

export async function publicProductsRoutes(app: FastifyInstance) {
  // Public storefront endpoints — no authentication required
  app.get('/', { schema: getPublicProductsSchema }, async (request: any, reply) => {
    try {
      const query = publicProductQuerySchema.parse(request.query);
      const result = await getPublicProducts(app, query);
      return sendSuccess(reply, result);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  app.get('/:slug', { schema: getPublicProductBySlugSchema }, async (request: any, reply) => {
    try {
      const { slug } = request.params as { slug: string };
      const { websiteId, websiteCode } = request.query as { websiteId?: string; websiteCode?: string };
      const result = await getPublicProductBySlug(app, slug, websiteId || websiteCode);
      return sendSuccess(reply, result);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });
}
