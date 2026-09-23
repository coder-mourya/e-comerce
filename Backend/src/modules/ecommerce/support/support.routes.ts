import type { FastifyInstance } from 'fastify';
import { sendSuccess, handleRouteError } from '../../../common/responses/api-response.js';
import {
  publicInquirySchema,
  adminReplyEmailSchema,
  adminTicketQuerySchema,
} from './support.schemas.js';
import {
  submitPublicInquiry,
  adminGetInquiries,
  adminSendEmailReply,
} from './support.service.js';
import {
  publicInquirySwaggerSchema,
  adminGetInquiriesSwaggerSchema,
  adminReplyEmailSwaggerSchema,
} from '../../../docs/website-admin-schemas.js';

export async function publicSupportRoutes(app: FastifyInstance) {
  // Public Customer Support Inquiry Endpoint (no login required)
  app.post(
    '/support/inquire',
    { schema: publicInquirySwaggerSchema },
    async (request, reply) => {
      try {
        const body = publicInquirySchema.parse(request.body);
        const result = await submitPublicInquiry(app, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}

export async function websiteAdminSupportRoutes(app: FastifyInstance) {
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

  // 1. List All Customer Support Inquiries
  app.get(
    '/website-admin/support/inquiries',
    { schema: adminGetInquiriesSwaggerSchema },
    async (request, reply) => {
      try {
        const query = adminTicketQuerySchema.parse(request.query);
        const result = await adminGetInquiries(app, query);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // 2. Admin Reply via Email
  app.post(
    '/website-admin/support/reply',
    { schema: adminReplyEmailSwaggerSchema },
    async (request, reply) => {
      try {
        const user = request.user as any;
        const body = adminReplyEmailSchema.parse(request.body);
        const result = await adminSendEmailReply(app, user.id || user.sub, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}
