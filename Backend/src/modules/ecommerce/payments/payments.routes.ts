import type { FastifyInstance } from 'fastify';
import { sendSuccess, handleRouteError } from '../../../common/responses/api-response.js';
import { createPaymentOrderSchema, verifyPaymentSchema } from './payments.schemas.js';
import { initiatePaymentOrder, verifyPaymentSignature, getAdminPayments, getAdminPaymentById } from './payments.service.js';
import {
  createPaymentSwaggerSchema,
  verifyPaymentSwaggerSchema,
  getAdminPaymentsSwaggerSchema,
  getAdminPaymentByIdSwaggerSchema,
} from '../../../docs/website-admin-schemas.js';

export async function publicPaymentRoutes(app: FastifyInstance) {
  // 1. Create Gateway Payment Order (Razorpay)
  app.post(
    '/payments/create-order',
    { schema: createPaymentSwaggerSchema },
    async (request, reply) => {
      try {
        const body = createPaymentOrderSchema.parse(request.body);
        const result = await initiatePaymentOrder(app, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 2. Verify Gateway Payment Signature
  app.post(
    '/payments/verify',
    { schema: verifyPaymentSwaggerSchema },
    async (request, reply) => {
      try {
        const body = verifyPaymentSchema.parse(request.body);
        const result = await verifyPaymentSignature(app, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}

// Website Admin Payment Routes
export async function websiteAdminPaymentRoutes(app: FastifyInstance) {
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

  // 1. List Payments & Revenue Summary
  app.get(
    '/website-admin/payments',
    { schema: getAdminPaymentsSwaggerSchema },
    async (request, reply) => {
      try {
        const query = request.query as any;
        const result = await getAdminPayments(app, query);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 2. Get Payment Detail with Audit Transactions
  app.get(
    '/website-admin/payments/:id',
    { schema: getAdminPaymentByIdSwaggerSchema },
    async (request, reply) => {
      try {
        const { id } = request.params as { id: string };
        const result = await getAdminPaymentById(app, id);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}
