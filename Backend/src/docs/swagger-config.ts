import type { SwaggerOptions } from '@fastify/swagger';
import type { FastifySwaggerUiOptions } from '@fastify/swagger-ui';
import { env } from '../config/env.js';

export const swaggerOptions = {
  openapi: {
    openapi: '3.0.3',
    info: {
      title: 'PD Checker API',
      description: `

## Roles

\`ADMIN\` · \`SUB_ADMIN\` · \`DISTRIBUTOR\` · \`TECHNICIAN\` · \`QC\`
`.trim(),
      version: '0.1.0',

    },
    servers: [
      {
        url: `http://localhost:3000${env.API_PREFIX}`,
        description: 'Local development',
      },
      {
        url: `https://i-magapi.appadvent.in${env.API_PREFIX}`,
        description: 'Staging Server',
      },
    ],
    tags: [
      {
        name: 'Health',
        description: 'Service liveness and dependency checks',
      },
      {
        name: 'Auth',
        description: 'Login, token refresh, password reset, and current user profile',
      },
      {
        name: 'Website Admin - Websites',
        description: 'Multi-website management, dynamic settings, and metadata',
      },
      {
        name: 'Website Admin - Preferences',
        description: 'Main admin location preference (EXISTING_ADMIN vs WEBSITE_ADMIN)',
      },
      {
        name: 'Website Admin - Subadmins',
        description: 'Website subadmin accounts, credentials, and access status',
      },
      {
        name: 'Website Admin - Categories',
        description: 'E-Commerce category hierarchy, CRUD, visibility, and SEO metadata',
      },
      {
        name: 'Website Admin - Products',
        description: 'E-Commerce product catalog, SKU matrix options, variants, and gallery media',
      },
      {
        name: 'E-Commerce Storefront',
        description: 'Public storefront product discovery and details endpoints',
      },
      {
        name: 'Website Admin - Storage',
        description: 'Reusable MinIO object storage image uploads and key deletion',
      },
      {
        name: 'Website Admin - Inventory',
        description: 'E-Commerce stock control, low-stock threshold alerts, manual adjustments, and audit trail logs',
      },
      {
        name: 'Website Admin - Customers',
        description: 'Registered customer directory management, address book inspection, and account status control',
      },
      {
        name: 'E-Commerce Storefront - Customer Account',
        description: 'Storefront customer authentication (Mobile OTP send/verify & signup), profile management, and multi-address book APIs',
      },
      {
        name: 'E-Commerce Storefront - Cart & Guest Cart Merging',
        description: 'Storefront customer shopping cart and guest local cart merging APIs',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description:
            'JWT access token from `/auth/login` or `/auth/refresh`. Example: `Authorization: Bearer eyJhbGciOi...`',
        },
      },
      schemas: {
        ErrorEnvelope: {
          type: 'object',
          required: ['success', 'error'],
          properties: {
            success: { type: 'boolean', enum: [false] },
            error: {
              type: 'object',
              required: ['code', 'message'],
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
                details: { type: 'object', additionalProperties: true },
              },
            },
          },
        },
      },
    },
  },
} satisfies SwaggerOptions;

export const swaggerUiOptions = {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'list',
    deepLinking: true,
    displayRequestDuration: true,
    filter: true,
    showExtensions: true,
    showCommonExtensions: true,
    tryItOutEnabled: true,
    persistAuthorization: true,
    syntaxHighlight: {
      activate: true,
      theme: 'agate',
    },
  },
  staticCSP: true,
} satisfies FastifySwaggerUiOptions;
