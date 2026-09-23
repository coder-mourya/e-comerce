import type { FastifyInstance } from 'fastify';
import { handleRouteError, sendSuccess } from '../../../common/responses/api-response.js';
import { authenticate } from '../../../common/middleware/auth.js';
import {
  createCategorySchema as createCategoryInputSchema,
  updateCategorySchema as updateCategoryInputSchema,
  categoryQuerySchema,
} from './categories.schemas.js';
import {
  createCategory,
  listCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from './categories.service.js';
import {
  listCategoriesSchema,
  createCategorySchema,
  getCategoryByIdSchema,
  updateCategorySchema,
  deleteCategorySchema,
} from '../../../docs/website-admin-schemas.js';

export async function categoriesRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  app.get('/', { schema: listCategoriesSchema }, async (request: any, reply) => {
    try {
      const query = categoryQuerySchema.parse(request.query);
      const result = await listCategories(app, query);
      return sendSuccess(reply, result);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  app.post('/', { schema: createCategorySchema }, async (request: any, reply) => {
    try {
      const body = createCategoryInputSchema.parse(request.body);
      const result = await createCategory(app, body);
      return sendSuccess(reply, result, 201);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  app.get('/:id', { schema: getCategoryByIdSchema }, async (request: any, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await getCategoryById(app, id);
      return sendSuccess(reply, result);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  app.put('/:id', { schema: updateCategorySchema }, async (request: any, reply) => {
    try {
      const { id } = request.params as { id: string };
      const body = updateCategoryInputSchema.parse(request.body);
      const result = await updateCategory(app, id, body);
      return sendSuccess(reply, result);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  app.delete('/:id', { schema: deleteCategorySchema }, async (request: any, reply) => {
    try {
      const { id } = request.params as { id: string };
      await deleteCategory(app, id);
      return sendSuccess(reply, { deleted: true });
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });
}
