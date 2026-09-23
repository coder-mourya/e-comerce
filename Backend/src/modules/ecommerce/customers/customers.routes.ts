import type { FastifyInstance } from 'fastify';
import { handleRouteError, sendSuccess } from '../../../common/responses/api-response.js';
import { authenticate } from '../../../common/middleware/auth.js';
import { AppError } from '../../../common/errors/app-error.js';
import {
  sendOtpSchema,
  verifyOtpSchema,
  otpSignupSchema,
  updateCustomerProfileSchema,
  customerAddressSchema,
  adminCustomerQuerySchema,
  adminUpdateCustomerStatusSchema,
} from './customers.schemas.js';
import {
  requestCustomerOtp,
  verifyCustomerOtp,
  completeCustomerSignup,
  getCustomerProfile,
  updateCustomerProfile,
  listCustomerAddresses,
  createCustomerAddress,
  updateCustomerAddress,
  deleteCustomerAddress,
  listAdminCustomers,
  getAdminCustomerById,
  updateAdminCustomerStatus,
} from './customers.service.js';
import {
  sendOtpSwaggerSchema,
  verifyOtpSwaggerSchema,
  otpSignupSwaggerSchema,
  getCustomerProfileSwaggerSchema,
  updateCustomerProfileSwaggerSchema,
  listCustomerAddressesSwaggerSchema,
  createCustomerAddressSwaggerSchema,
  updateCustomerAddressSwaggerSchema,
  deleteCustomerAddressSwaggerSchema,
  listAdminCustomersSwaggerSchema,
  getAdminCustomerByIdSwaggerSchema,
  updateAdminCustomerStatusSwaggerSchema,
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

// Storefront Customer Routes (/api/v1/public/customer)
export async function publicCustomerRoutes(app: FastifyInstance) {
  // Request Mobile OTP
  app.post(
    '/auth/send-otp',
    { schema: sendOtpSwaggerSchema },
    async (request, reply) => {
      try {
        const body = sendOtpSchema.parse(request.body);
        const result = await requestCustomerOtp(app, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Verify Mobile OTP
  app.post(
    '/auth/verify-otp',
    { schema: verifyOtpSwaggerSchema },
    async (request, reply) => {
      try {
        const body = verifyOtpSchema.parse(request.body);
        const result = await verifyCustomerOtp(app, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Complete Signup (for new customers)
  app.post(
    '/auth/signup',
    { schema: otpSignupSwaggerSchema },
    async (request, reply) => {
      try {
        const body = otpSignupSchema.parse(request.body);
        const result = await completeCustomerSignup(app, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Authenticated Customer Profile & Address Book Group
  app.register(async (authApp) => {
    authApp.addHook('preHandler', authenticateCustomer);

    // Get Profile
    authApp.get(
      '/profile',
      { schema: getCustomerProfileSwaggerSchema },
      async (request: any, reply) => {
        try {
          const customerId = request.user.sub || request.user.id;
          const result = await getCustomerProfile(app, customerId);
          return sendSuccess(reply, result);
        } catch (error) {
          return handleRouteError(reply, error);
        }
      }
    );

    // Update Profile
    authApp.put(
      '/profile',
      { schema: updateCustomerProfileSwaggerSchema },
      async (request: any, reply) => {
        try {
          const customerId = request.user.sub || request.user.id;
          const body = updateCustomerProfileSchema.parse(request.body);
          const result = await updateCustomerProfile(app, customerId, body);
          return sendSuccess(reply, result);
        } catch (error) {
          return handleRouteError(reply, error);
        }
      }
    );

    // Address Book: List
    authApp.get(
      '/addresses',
      { schema: listCustomerAddressesSwaggerSchema },
      async (request: any, reply) => {
        try {
          const customerId = request.user.sub || request.user.id;
          const result = await listCustomerAddresses(app, customerId);
          return sendSuccess(reply, result);
        } catch (error) {
          return handleRouteError(reply, error);
        }
      }
    );

    // Address Book: Create
    authApp.post(
      '/addresses',
      { schema: createCustomerAddressSwaggerSchema },
      async (request: any, reply) => {
        try {
          const customerId = request.user.sub || request.user.id;
          const body = customerAddressSchema.parse(request.body);
          const result = await createCustomerAddress(app, customerId, body);
          return sendSuccess(reply, result);
        } catch (error) {
          return handleRouteError(reply, error);
        }
      }
    );

    // Address Book: Update
    authApp.put(
      '/addresses/:id',
      { schema: updateCustomerAddressSwaggerSchema },
      async (request: any, reply) => {
        try {
          const customerId = request.user.sub || request.user.id;
          const addressId = (request.params as any).id;
          const body = customerAddressSchema.parse(request.body);
          const result = await updateCustomerAddress(app, customerId, addressId, body);
          return sendSuccess(reply, result);
        } catch (error) {
          return handleRouteError(reply, error);
        }
      }
    );

    // Address Book: Delete
    authApp.delete(
      '/addresses/:id',
      { schema: deleteCustomerAddressSwaggerSchema },
      async (request: any, reply) => {
        try {
          const customerId = request.user.sub || request.user.id;
          const addressId = (request.params as any).id;
          const result = await deleteCustomerAddress(app, customerId, addressId);
          return sendSuccess(reply, result);
        } catch (error) {
          return handleRouteError(reply, error);
        }
      }
    );
  });
}

// Website Admin Customer Control Routes (/api/v1/website-admin/customers)
export async function adminCustomerRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  // List Customers
  app.get(
    '/',
    { schema: listAdminCustomersSwaggerSchema },
    async (request, reply) => {
      try {
        const query = adminCustomerQuerySchema.parse(request.query);
        const result = await listAdminCustomers(app, query);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Get Customer Details & Saved Addresses
  app.get(
    '/:id',
    { schema: getAdminCustomerByIdSwaggerSchema },
    async (request: any, reply) => {
      try {
        const customerId = request.params.id;
        const result = await getAdminCustomerById(app, customerId);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Block / Unblock Customer Status
  app.patch(
    '/:id/status',
    { schema: updateAdminCustomerStatusSwaggerSchema },
    async (request: any, reply) => {
      try {
        const customerId = request.params.id;
        const body = adminUpdateCustomerStatusSchema.parse(request.body);
        const result = await updateAdminCustomerStatus(app, customerId, body);
        return sendSuccess(reply, result);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );
}
