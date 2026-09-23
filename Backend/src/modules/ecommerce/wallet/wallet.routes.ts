import type { FastifyInstance } from 'fastify';
import { sendSuccess, handleRouteError } from '../../../common/responses/api-response.js';
import {
  topupWalletSchema,
  verifyWalletTopupSchema,
  adminAdjustWalletSchema,
  adminBlockWalletSchema,
  walletQuerySchema,
} from './wallet.schemas.js';
import {
  getCustomerWalletTransactions,
  initiateWalletTopup,
  verifyWalletTopup,
  adminAdjustWalletBalance,
  adminSetWalletBlockStatus,
  getAdminWalletsList,
  getOrCreateCustomerWallet,
} from './wallet.service.js';
import {
  getCustomerWalletSwaggerSchema,
  getCustomerWalletTransactionsSwaggerSchema,
  initiateWalletTopupSwaggerSchema,
  verifyWalletTopupSwaggerSchema,
  getAdminWalletsSwaggerSchema,
  adminAdjustWalletSwaggerSchema,
  adminBlockWalletSwaggerSchema,
} from '../../../docs/website-admin-schemas.js';

export async function publicCustomerWalletRoutes(app: FastifyInstance) {
  // Pre-handler hook for Customer JWT Auth
  app.addHook('preHandler', async (request, reply) => {
    try {
      await request.jwtVerify();
      if (request.user?.userType !== 'WEBSITE_CUSTOMER') {
        return reply.status(401).send({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Customer authentication required' },
        });
      }
    } catch (err) {
      return reply.status(401).send({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Customer authentication required' },
      });
    }
  });

  // 1. Get Customer Wallet Balance
  app.get(
    '/wallet',
    { schema: getCustomerWalletSwaggerSchema },
    async (request, reply) => {
      try {
        const user = request.user as any;
        const query = request.query as any;
        const websiteId = query.websiteId || user.websiteId;
        const wallet = await getOrCreateCustomerWallet(app, user.id || user.sub, websiteId);
        return sendSuccess(reply, { wallet });
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 2. Get Customer Wallet Transaction History
  app.get(
    '/wallet/transactions',
    { schema: getCustomerWalletTransactionsSwaggerSchema },
    async (request, reply) => {
      try {
        const user = request.user as any;
        const query = request.query as any;
        const websiteId = query.websiteId || user.websiteId;
        const result = await getCustomerWalletTransactions(app, user.id || user.sub, websiteId, query);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 3. Initiate Wallet Top-Up
  app.post(
    '/wallet/topup',
    { schema: initiateWalletTopupSwaggerSchema },
    async (request, reply) => {
      try {
        const user = request.user as any;
        const query = request.query as any;
        const websiteId = query.websiteId || user.websiteId;
        const body = topupWalletSchema.parse(request.body);
        const result = await initiateWalletTopup(app, user.id || user.sub, websiteId, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 4. Verify Wallet Top-Up Signature
  app.post(
    '/wallet/topup/verify',
    { schema: verifyWalletTopupSwaggerSchema },
    async (request, reply) => {
      try {
        const user = request.user as any;
        const query = request.query as any;
        const websiteId = query.websiteId || user.websiteId;
        const body = verifyWalletTopupSchema.parse(request.body);
        const result = await verifyWalletTopup(app, user.id || user.sub, websiteId, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}

export async function websiteAdminWalletRoutes(app: FastifyInstance) {
  // Pre-handler hook for Admin JWT Auth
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

  // 1. List Customer Wallets
  app.get(
    '/website-admin/wallets',
    { schema: getAdminWalletsSwaggerSchema },
    async (request, reply) => {
      try {
        const query = walletQuerySchema.parse(request.query);
        const result = await getAdminWalletsList(app, query);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 2. Admin Manual Wallet Balance Adjustment
  app.post(
    '/website-admin/wallets/adjust',
    { schema: adminAdjustWalletSwaggerSchema },
    async (request, reply) => {
      try {
        const user = request.user as any;
        const body = adminAdjustWalletSchema.parse(request.body);
        const result = await adminAdjustWalletBalance(app, user.id || user.sub, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 3. Block / Unblock Customer Wallet
  app.post(
    '/website-admin/wallets/block',
    { schema: adminBlockWalletSwaggerSchema },
    async (request, reply) => {
      try {
        const user = request.user as any;
        const body = adminBlockWalletSchema.parse(request.body);
        const result = await adminSetWalletBlockStatus(app, user.id || user.sub, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}
