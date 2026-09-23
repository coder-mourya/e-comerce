import { ZodError } from 'zod';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import fastifyMultipart from '@fastify/multipart';
import fastifyWebsocket from '@fastify/websocket';
import { env, getCorsOrigins } from './config/env.js';
import { AppError } from './common/errors/app-error.js';
import { handleRouteError } from './common/responses/api-response.js';
import { swaggerOptions, swaggerUiOptions } from './docs/swagger-config.js';
import prismaPlugin from './plugins/prisma.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { websitesRoutes } from './modules/ecommerce/websites/websites.routes.js';
import { adminPreferenceRoutes } from './modules/ecommerce/websites/admin-preference.routes.js';
import { subadminRoutes } from './modules/ecommerce/websites/subadmin.routes.js';
import { categoriesRoutes as websiteCategoriesRoutes } from './modules/ecommerce/catalog/categories.routes.js';
import { productsRoutes as websiteProductsRoutes } from './modules/ecommerce/catalog/products.routes.js';
import { publicProductsRoutes } from './modules/ecommerce/catalog/public-products.routes.js';
import { storageRoutes } from './modules/ecommerce/storage/storage.routes.js';
import { inventoryRoutes } from './modules/ecommerce/inventory/inventory.routes.js';
import { publicCustomerRoutes, adminCustomerRoutes } from './modules/ecommerce/customers/customers.routes.js';
import { publicCartRoutes } from './modules/ecommerce/cart/cart.routes.js';
import { publicOrderRoutes, websiteAdminOrderRoutes } from './modules/ecommerce/orders/orders.routes.js';
import { publicPaymentRoutes, websiteAdminPaymentRoutes } from './modules/ecommerce/payments/payments.routes.js';
import { publicCustomerWalletRoutes, websiteAdminWalletRoutes } from './modules/ecommerce/wallet/wallet.routes.js';
import { publicSupportRoutes, websiteAdminSupportRoutes } from './modules/ecommerce/support/support.routes.js';
import { dashboardRoutes as websiteAdminDashboardRoutes } from './modules/ecommerce/dashboard/dashboard.routes.js';
import { addConnection, removeConnection } from './common/websocket.js';

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === 'development' ? 'info' : 'warn',
      transport:
        env.NODE_ENV === 'development'
          ? {
            target: 'pino-pretty',
            options: { colorize: true },
          }
          : undefined,
    },
    ajv: {
      customOptions: {
        strict: false,
      },
    },
  });

  // Filter out noisy request logging for Swagger documentation and static assets
  app.addHook('onRequest', async (request) => {
    const url = request.raw.url || '';
    if (
      url === '/' ||
      url === '/favicon.ico' ||
      url.startsWith('/docs')
    ) {
      request.log.level = 'silent';
    }
  });

  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, {
    origin: getCorsOrigins(),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  await app.register(jwt, {
    secret: env.JWT_ACCESS_SECRET,
  });

  await app.register(fastifyWebsocket);

  await app.register(swagger, swaggerOptions);
  await app.register(swaggerUi, swaggerUiOptions);

  await app.register(prismaPlugin);

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return handleRouteError(
        reply,
        new AppError('VALIDATION_ERROR', 'Request validation failed', 400, error.flatten()),
      );
    }

    if (error instanceof AppError) {
      return handleRouteError(reply, error);
    }

    const fastifyError = error as { validation?: unknown; message?: string };
    if (fastifyError.validation) {
      return handleRouteError(
        reply,
        new AppError('VALIDATION_ERROR', fastifyError.message ?? 'Validation failed', 400, fastifyError.validation),
      );
    }

    request.log.error(error);
    return handleRouteError(reply, error);
  });

  await app.register(fastifyMultipart, {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB
    },
  });

  // System & Health
  await app.register(healthRoutes, { prefix: env.API_PREFIX });

  // Super Admin Authentication
  await app.register(authRoutes, { prefix: `${env.API_PREFIX}/auth` });

  // E-Commerce & Multi-Website Administration
  await app.register(websitesRoutes, { prefix: `${env.API_PREFIX}/website-admin/websites` });
  await app.register(adminPreferenceRoutes, { prefix: `${env.API_PREFIX}/admin/location-preference` });
  await app.register(subadminRoutes, { prefix: `${env.API_PREFIX}/website-admin/subadmins` });
  await app.register(websiteCategoriesRoutes, { prefix: `${env.API_PREFIX}/website-admin/categories` });
  await app.register(websiteProductsRoutes, { prefix: `${env.API_PREFIX}/website-admin/products` });
  await app.register(publicProductsRoutes, { prefix: `${env.API_PREFIX}/public/products` });
  await app.register(storageRoutes, { prefix: `${env.API_PREFIX}/website-admin/storage` });
  await app.register(inventoryRoutes, { prefix: `${env.API_PREFIX}/website-admin/inventory` });
  await app.register(publicCustomerRoutes, { prefix: `${env.API_PREFIX}/public/customer` });
  await app.register(adminCustomerRoutes, { prefix: `${env.API_PREFIX}/website-admin/customers` });
  await app.register(publicCartRoutes, { prefix: `${env.API_PREFIX}/public/cart` });
  await app.register(publicOrderRoutes, { prefix: env.API_PREFIX });
  await app.register(websiteAdminOrderRoutes, { prefix: env.API_PREFIX });
  await app.register(publicPaymentRoutes, { prefix: `${env.API_PREFIX}/public` });
  await app.register(websiteAdminPaymentRoutes, { prefix: env.API_PREFIX });
  await app.register(publicCustomerWalletRoutes, { prefix: `${env.API_PREFIX}/public/customer` });
  await app.register(websiteAdminWalletRoutes, { prefix: env.API_PREFIX });
  await app.register(publicSupportRoutes, { prefix: `${env.API_PREFIX}/public` });
  await app.register(websiteAdminSupportRoutes, { prefix: env.API_PREFIX });
  await app.register(websiteAdminDashboardRoutes, { prefix: `${env.API_PREFIX}/website-admin/dashboard` });

  // WebSocket support
  app.get(
    `${env.API_PREFIX}/ws`,
    { websocket: true, schema: { hide: true } },
    (connection: any, req) => {
      const socket = connection;
      let authenticatedConn: any = null;

      const authTimeout = setTimeout(() => {
        if (!authenticatedConn) {
          socket.close(4001, 'Unauthorized: Auth timeout');
        }
      }, 10000);

      const authenticateWs = async (token: string) => {
        try {
          const decoded = app.jwt.verify<any>(token);
          if (decoded) {
            const userId = decoded.id || decoded.sub;
            authenticatedConn = addConnection(socket, {
              id: userId,
              userType: decoded.userType || 'WEBSITE_SUBADMIN',
              distributorId: null,
              permissions: decoded.permissions || []
            });

            clearTimeout(authTimeout);
            socket.send(JSON.stringify({ event: 'auth_success' }));
          }
        } catch (err) {
          socket.close(4001, 'Unauthorized: Invalid token');
        }
      };

      const query = (req.query as any) || {};
      if (query.token) {
        authenticateWs(query.token);
      } else {
        const urlObj = new URL(req.url || '', 'http://localhost');
        const token = urlObj.searchParams.get('token');
        if (token) {
          authenticateWs(token);
        }
      }

      socket.on('message', async (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          if (data.event === 'auth' && data.token) {
            await authenticateWs(data.token);
          }
        } catch (e) {
          // Ignore
        }
      });

      socket.on('close', () => {
        clearTimeout(authTimeout);
        removeConnection(socket);
      });

      socket.on('error', () => {
        clearTimeout(authTimeout);
        removeConnection(socket);
      });
    }
  );

  app.get(
    '/',
    {
      schema: {
        hide: true,
      },
    },
    async (_request, reply) => {
      return reply.send({
        name: 'E-Commerce Platform API',
        version: '1.0.0',
        docs: `${env.APP_URL}/docs`,
        health: `${env.APP_URL}${env.API_PREFIX}/health`,
      });
    },
  );

  return app;
}

