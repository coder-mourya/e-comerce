import type { FastifyInstance } from 'fastify';
import { handleRouteError, sendSuccess } from '../../../common/responses/api-response.js';
import { authenticate } from '../../../common/middleware/auth.js';
import {
  adjustStockSchema,
  inventoryQuerySchema,
  inventoryLogQuerySchema,
} from './inventory.schemas.js';
import {
  listInventory,
  getLowStockItems,
  adjustStock,
  getInventoryLogs,
} from './inventory.service.js';
import {
  listInventorySchema,
  getLowStockInventorySchema,
  adjustStockSchema as adjustStockSwaggerSchema,
  getInventoryLogsSchema,
} from '../../../docs/website-admin-schemas.js';

export async function inventoryRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  // List inventory items with status & pagination
  app.get(
    '/',
    { schema: listInventorySchema },
    async (request, reply) => {
      try {
        const query = inventoryQuerySchema.parse(request.query);
        const result = await listInventory(app, query);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Get low-stock items below threshold
  app.get(
    '/low-stock',
    { schema: getLowStockInventorySchema },
    async (request, reply) => {
      try {
        const websiteId = (request.query as any)?.websiteId;
        const result = await getLowStockItems(app, websiteId);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Manual stock adjustment (STOCK_IN, STOCK_OUT, ADJUSTMENT)
  app.patch(
    '/adjust',
    { schema: adjustStockSwaggerSchema },
    async (request: any, reply) => {
      try {
        const body = adjustStockSchema.parse(request.body);
        const currentUserId = request.user?.id || request.user?.sub;
        const result = await adjustStock(app, body, currentUserId);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Get audit log history of stock changes
  app.get(
    '/logs',
    { schema: getInventoryLogsSchema },
    async (request, reply) => {
      try {
        const query = inventoryLogQuerySchema.parse(request.query);
        const result = await getInventoryLogs(app, query);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}
