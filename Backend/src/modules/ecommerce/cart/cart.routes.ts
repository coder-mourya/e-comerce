import type { FastifyInstance } from 'fastify';
import { handleRouteError, sendSuccess } from '../../../common/responses/api-response.js';
import { AppError } from '../../../common/errors/app-error.js';
import { cartItemInputSchema, cartMergeSchema, updateCartItemSchema } from './cart.schemas.js';
import {
  getCustomerCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  mergeCustomerCart,
} from './cart.service.js';
import {
  getCustomerCartSwaggerSchema,
  addCartItemSwaggerSchema,
  updateCartItemSwaggerSchema,
  removeCartItemSwaggerSchema,
  mergeCustomerCartSwaggerSchema,
} from '../../../docs/website-admin-schemas.js';

// Middleware for Storefront Customer Authentication
async function authenticateCustomer(request: any, reply: any) {
  try {
    await request.jwtVerify();
    if (request.user?.userType !== 'WEBSITE_CUSTOMER') {
      throw new AppError('UNAUTHORIZED', 'Customer access token required.', 401);
    }
  } catch (err) {
    return reply.status(401).send({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid or expired customer token' },
    });
  }
}

export async function publicCartRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticateCustomer);

  // Get Cart
  app.get(
    '/',
    { schema: getCustomerCartSwaggerSchema },
    async (request: any, reply) => {
      try {
        const customerId = request.user.sub || request.user.id;
        const result = await getCustomerCart(app, customerId);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Add Item to Cart
  app.post(
    '/items',
    { schema: addCartItemSwaggerSchema },
    async (request: any, reply) => {
      try {
        const customerId = request.user.sub || request.user.id;
        const body = cartItemInputSchema.parse(request.body);
        const result = await addCartItem(app, customerId, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Update Cart Item Quantity
  app.put(
    '/items/:id',
    { schema: updateCartItemSwaggerSchema },
    async (request: any, reply) => {
      try {
        const customerId = request.user.sub || request.user.id;
        const itemId = request.params.id;
        const body = updateCartItemSchema.parse(request.body);
        const result = await updateCartItem(app, customerId, itemId, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Delete Cart Item
  app.delete(
    '/items/:id',
    { schema: removeCartItemSwaggerSchema },
    async (request: any, reply) => {
      try {
        const customerId = request.user.sub || request.user.id;
        const itemId = request.params.id;
        const result = await removeCartItem(app, customerId, itemId);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Merge Guest Cart into Customer Cart
  app.post(
    '/merge',
    { schema: mergeCustomerCartSwaggerSchema },
    async (request: any, reply) => {
      try {
        const customerId = request.user.sub || request.user.id;
        const body = cartMergeSchema.parse(request.body);
        const result = await mergeCustomerCart(app, customerId, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}
