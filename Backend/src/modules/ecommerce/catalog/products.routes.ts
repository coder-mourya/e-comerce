import type { FastifyInstance } from 'fastify';
import { handleRouteError, sendSuccess } from '../../../common/responses/api-response.js';
import { authenticate } from '../../../common/middleware/auth.js';
import {
  createProductSchema as createProductInputSchema,
  updateProductSchema as updateProductInputSchema,
  productQuerySchema,
} from './products.schemas.js';
import {
  createProduct,
  listProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from './products.service.js';
import {
  listProductsSchema,
  createProductSchema,
  getProductByIdSchema,
  updateProductSchema,
  deleteProductSchema,
} from '../../../docs/website-admin-schemas.js';

export async function productsRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  app.get('/', { schema: listProductsSchema }, async (request: any, reply) => {
    try {
      const query = productQuerySchema.parse(request.query);
      const result = await listProducts(app, query);
      return sendSuccess(reply, result);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  app.post('/', { schema: createProductSchema }, async (request: any, reply) => {
    try {
      const body = createProductInputSchema.parse(request.body);
      const result = await createProduct(app, body);
      return sendSuccess(reply, result, 201);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  app.get('/:id', { schema: getProductByIdSchema }, async (request: any, reply) => {
    try {
      const { id } = request.params as { id: string };
      const result = await getProductById(app, id);
      return sendSuccess(reply, result);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  app.put('/:id', { schema: updateProductSchema }, async (request: any, reply) => {
    try {
      const { id } = request.params as { id: string };
      const body = updateProductInputSchema.parse(request.body);
      const result = await updateProduct(app, id, body);
      return sendSuccess(reply, result);
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });

  app.delete('/:id', { schema: deleteProductSchema }, async (request: any, reply) => {
    try {
      const { id } = request.params as { id: string };
      await deleteProduct(app, id);
      return sendSuccess(reply, { deleted: true });
    } catch (error) {
      return handleRouteError(reply, error);
    }
  });
}
