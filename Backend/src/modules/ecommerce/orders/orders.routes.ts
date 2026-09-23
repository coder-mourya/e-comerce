import type { FastifyInstance } from 'fastify';
import { sendSuccess, sendError, handleRouteError } from '../../../common/responses/api-response.js';
import {
  checkoutCalculateSchema,
  createOrderSchema,
  adminOrderQuerySchema,
  updateOrderStatusSchema,
} from './orders.schemas.js';
import {
  calculateCheckoutSummary,
  createOrderWithSnapshots,
  getOrderById,
  getCustomerOrders,
  getWebsiteAdminOrders,
  updateOrderStatus,
} from './orders.service.js';
import {
  checkoutCalculateSwaggerSchema,
  createOrderSwaggerSchema,
  getOrdersSwaggerSchema,
  getOrderByIdSwaggerSchema,
  updateOrderStatusSwaggerSchema,
} from '../../../docs/website-admin-schemas.js';

// Public & Customer Order Routes
export async function publicOrderRoutes(app: FastifyInstance) {
  // 1. Calculate Checkout Summary
  app.post(
    '/checkout/calculate',
    { schema: checkoutCalculateSwaggerSchema },
    async (request, reply) => {
      try {
        const body = checkoutCalculateSchema.parse(request.body);
        const result = await calculateCheckoutSummary(app, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 2. Create Order (Checkout)
  app.post(
    '/checkout/create-order',
    { schema: createOrderSwaggerSchema },
    async (request, reply) => {
      try {
        const body = createOrderSchema.parse(request.body);
        let customerId: string | undefined = undefined;

        // Extract customer ID if bearer token present
        if (request.headers.authorization) {
          try {
            const decoded: any = await request.jwtVerify();
            if (decoded?.sub && decoded?.userType === 'WEBSITE_CUSTOMER') {
              customerId = decoded.sub;
            }
          } catch (e) {
            // Ignore guest checkout
          }
        }

        const result = await createOrderWithSnapshots(app, body, customerId);
        return sendSuccess(reply, result, 201);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 3. Customer Order History
  app.get(
    '/customer/orders',
    { schema: getOrdersSwaggerSchema },
    async (request, reply) => {
      try {
        const decoded: any = await request.jwtVerify();
        if (decoded?.userType !== 'WEBSITE_CUSTOMER') {
          return sendError(reply, 'FORBIDDEN', 'Customer authentication required', 403);
        }

        const query = request.query as { page?: string; limit?: string };
        const result = await getCustomerOrders(
          app,
          decoded.sub,
          Number(query.page) || 1,
          Number(query.limit) || 20
        );
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 4. Customer Order Detail
  app.get(
    '/customer/orders/:id',
    { schema: getOrderByIdSwaggerSchema },
    async (request, reply) => {
      try {
        const decoded: any = await request.jwtVerify();
        const { id } = request.params as { id: string };
        const order = await getOrderById(app, id);

        if (order.customerId && order.customerId !== decoded.sub) {
          return sendError(reply, 'FORBIDDEN', 'Access denied to this order', 403);
        }

        return sendSuccess(reply, order);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}

// Website Admin Order Routes
export async function websiteAdminOrderRoutes(app: FastifyInstance) {
  // Pre-handler hook to enforce Admin JWT auth
  app.addHook('preHandler', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.status(401).send({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Admin authentication required' },
      });
    }
  });

  // 1. List Website Admin Orders
  app.get(
    '/website-admin/orders',
    { schema: getOrdersSwaggerSchema },
    async (request, reply) => {
      try {
        const query = adminOrderQuerySchema.parse(request.query);
        const result = await getWebsiteAdminOrders(app, query);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 2. Get Website Admin Order Detail
  app.get(
    '/website-admin/orders/:id',
    { schema: getOrderByIdSwaggerSchema },
    async (request, reply) => {
      try {
        const { id } = request.params as { id: string };
        const result = await getOrderById(app, id);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 3. Update Website Admin Order Status
  app.patch(
    '/website-admin/orders/:id/status',
    { schema: updateOrderStatusSwaggerSchema },
    async (request, reply) => {
      try {
        const { id } = request.params as { id: string };
        const body = updateOrderStatusSchema.parse(request.body);
        const user = request.user as { sub?: string; role?: string };
        const result = await updateOrderStatus(app, id, body, user?.role || 'ADMIN', user?.sub);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}
