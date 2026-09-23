import {
  authTokensDataSchema,
  distributorSchema,
  errorResponse,
  invalidCredentialsExample,
  loginSuccessExample,
  successEnvelope,
  unauthorizedExample,
  userSummarySchema,
  validationErrorExample,
} from './schemas.js';

const currentUserExample = {
  success: true,
  data: {
    id: '03b90244-cd3a-40a2-b42b-8bfb402e99ef',
    email: 'admin@yopmail.com',
    firstName: 'System',
    lastName: 'Admin',
    status: 'ACTIVE',
    role: 'ADMIN',
    permissions: [
      'users:manage',
      'distributors:manage',
      'measurements:read_all',
      'orders:manage',
      'inventory:manage',
      'billing:manage',
      'reports:view',
      'roles:manage',
    ],
    distributor: null,
  },
};

const distributorMeExample = {
  success: true,
  data: {
    id: 'f1e2d3c4-b5a6-7890-1234-567890abcdef',
    email: 'distributer@yopmail.com',
    firstName: 'Demo',
    lastName: 'Distributor',
    status: 'ACTIVE',
    role: 'DISTRIBUTOR',
    permissions: ['measurements:create', 'measurements:read_own', 'profile:manage'],
    distributor: {
      id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      userId: 'f1e2d3c4-b5a6-7890-1234-567890abcdef',
      storeName: 'Demo Optical Store',
      mobile: '+919999999999',
      address: '123 Demo Street',
      salesChannel: 'retail',
      createdAt: '2026-07-01T10:00:00.000Z',
      updatedAt: '2026-07-01T10:00:00.000Z',
    },
  },
};

export const healthRouteSchema = {
  tags: ['Health'],
  summary: 'Health check',
  description:
    'Returns API liveness and PostgreSQL connectivity. Use this for load balancers and uptime monitors.',
  operationId: 'getHealth',
  response: {
    200: {
      description: 'Service is healthy and database is reachable',
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          additionalProperties: true,
          properties: {
            status: { type: 'string', example: 'ok' },
            database: { type: 'string', example: 'connected' },
            timestamp: { type: 'string', format: 'date-time', example: '2026-07-01T10:30:00.000Z' },
            version: { type: 'string', example: '0.1.0' },
          },
        },
      },
      example: {
        success: true,
        data: {
          status: 'ok',
          database: 'connected',
          timestamp: '2026-07-01T10:30:00.000Z',
          version: '0.1.0',
        },
      },
    },
    503: {
      description: 'Service is up but database is unreachable',
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          additionalProperties: true,
          properties: {
            status: { type: 'string', example: 'degraded' },
            database: { type: 'string', example: 'disconnected' },
            timestamp: { type: 'string', format: 'date-time' },
            version: { type: 'string', example: '0.1.0' },
          },
        },
      },
      example: {
        success: true,
        data: {
          status: 'degraded',
          database: 'disconnected',
          timestamp: '2026-07-01T10:30:00.000Z',
          version: '0.1.0',
        },
      },
    },
  },
};

export const loginRouteSchema = {
  tags: ['Auth'],
  summary: 'Login',
  description:
    'Authenticate with email and password. Returns a short-lived **access token** and a long-lived **refresh token**.',
  operationId: 'login',
  body: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: {
        type: 'string',
        format: 'email',
        description: 'Registered user email',
      },
      password: {
        type: 'string',
        minLength: 6,
        description: 'Account password',
      },
    },
    example: {
      email: 'admin@yopmail.com',
      password: 'String@123',
    },
  },
  response: {
    200: {
      description: 'Login successful — token pair and user summary',
      ...successEnvelope(authTokensDataSchema, loginSuccessExample),
      additionalProperties: true,
    },
    400: { ...errorResponse('Validation failed', validationErrorExample), additionalProperties: true },
    401: {
      ...errorResponse('Invalid email or password', invalidCredentialsExample),
      additionalProperties: true,
    },
  },
};

export const refreshRouteSchema = {
  tags: ['Auth'],
  summary: 'Refresh access token',
  description:
    'Exchange a valid refresh token for a **new** access token and refresh token. The previous refresh token is invalidated (rotation).',
  operationId: 'refreshToken',
  body: {
    type: 'object',
    required: ['refreshToken'],
    properties: {
      refreshToken: {
        type: 'string',
        description: 'Refresh token from login or previous refresh',
      },
    },
    example: {
      refreshToken: 'a12b61c1f76daf7149b54c28ee3496938bd3f129940daacde8e97915362ee1fa',
    },
  },
  response: {
    200: {
      description: 'New token pair issued',
      ...successEnvelope(authTokensDataSchema, loginSuccessExample),
      additionalProperties: true,
    },
    400: { ...errorResponse('Validation failed', validationErrorExample), additionalProperties: true },
    401: {
      ...errorResponse('Invalid or expired refresh token', {
        success: false,
        error: {
          code: 'INVALID_REFRESH_TOKEN',
          message: 'Invalid or expired refresh token',
        },
      }),
      additionalProperties: true,
    },
  },
};

export const logoutRouteSchema = {
  tags: ['Auth'],
  summary: 'Logout',
  description: 'Invalidate the provided refresh token so it can no longer be used to obtain access tokens.',
  operationId: 'logout',
  body: {
    type: 'object',
    required: ['refreshToken'],
    properties: {
      refreshToken: { type: 'string' },
    },
    example: {
      refreshToken: 'a12b61c1f76daf7149b54c28ee3496938bd3f129940daacde8e97915362ee1fa',
    },
  },
  response: {
    200: {
      description: 'Refresh token invalidated',
      ...successEnvelope(
        {
          type: 'object',
          additionalProperties: true,
          properties: {
            loggedOut: { type: 'boolean', example: true },
          },
        },
        { success: true, data: { loggedOut: true } },
      ),
      additionalProperties: true,
    },
    400: { ...errorResponse('Validation failed', validationErrorExample), additionalProperties: true },
  },
};

export const forgotPasswordRouteSchema = {
  tags: ['Auth'],
  summary: 'Forgot password',
  description:
    'Request a password reset. Always returns a generic success message (does not reveal whether the email exists). In **development**, the response may include `devResetToken` for testing.',
  operationId: 'forgotPassword',
  body: {
    type: 'object',
    required: ['email'],
    properties: {
      email: { type: 'string', format: 'email' },
    },
    example: { email: 'admin@yopmail.com' },
  },
  response: {
    200: {
      description: 'Reset instructions accepted (token returned only in development)',
      ...successEnvelope(
        {
          type: 'object',
          additionalProperties: true,
          properties: {
            message: {
              type: 'string',
              example: 'If an account exists for this email, a reset link has been sent.',
            },
            devResetToken: {
              type: 'string',
              description: 'Present only when NODE_ENV=development',
              example: '3f8a9c2b1d4e5f678901234567890abcdef1234567890abcdef1234567890ab',
            },
          },
        },
        {
          success: true,
          data: {
            message: 'If an account exists for this email, a reset link has been sent.',
            devResetToken: '3f8a9c2b1d4e5f678901234567890abcdef1234567890abcdef1234567890ab',
          },
        },
      ),
      additionalProperties: true,
    },
    400: { ...errorResponse('Validation failed', validationErrorExample), additionalProperties: true },
  },
};

export const resetPasswordRouteSchema = {
  tags: ['Auth'],
  summary: 'Reset password',
  description:
    'Set a new password using the token from the forgot-password flow. Invalidates all existing refresh tokens for that user.',
  operationId: 'resetPassword',
  body: {
    type: 'object',
    required: ['token', 'password', 'confirmPassword'],
    properties: {
      token: {
        type: 'string',
        description: 'One-time reset token from forgot-password',
      },
      password: {
        type: 'string',
        minLength: 6,
        maxLength: 128,
        description: 'New password',
      },
      confirmPassword: {
        type: 'string',
        minLength: 6,
        maxLength: 128,
        description: 'Confirm new password',
      },
    },
    example: {
      token: '3f8a9c2b1d4e5f678901234567890abcdef1234567890abcdef1234567890ab',
      password: 'NewSecure@Pass99',
      confirmPassword: 'NewSecure@Pass99',
    },
  },
  response: {
    200: {
      description: 'Password updated successfully',
      ...successEnvelope(
        {
          type: 'object',
          additionalProperties: true,
          properties: {
            message: { type: 'string', example: 'Password has been reset successfully.' },
          },
        },
        { success: true, data: { message: 'Password has been reset successfully.' } },
      ),
      additionalProperties: true,
    },
    400: {
      ...errorResponse('Invalid token or validation failed', {
        success: false,
        error: {
          code: 'INVALID_RESET_TOKEN',
          message: 'Invalid or expired reset token',
        },
      }),
      additionalProperties: true,
    },
  },
};

export const meRouteSchema = {
  tags: ['Auth'],
  summary: 'Current user profile',
  description: [
    'Returns the authenticated user, role, permissions, and distributor profile (when applicable).',
    'Requires a valid Bearer access token.',
    '',
    '**Admin response** is shown as the primary example.',
    '**Distributor response** includes nested store details:',
    '',
    '```json',
    JSON.stringify(distributorMeExample, null, 2),
    '```',
  ].join('\n'),
  operationId: 'getCurrentUser',
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      description: 'Authenticated user profile',
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          additionalProperties: true,
          properties: {
            id: { type: 'string', format: 'uuid' },
            email: { type: 'string', format: 'email' },
            firstName: { type: 'string', nullable: true },
            lastName: { type: 'string', nullable: true },
            status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'PENDING'], example: 'ACTIVE' },
            role: userSummarySchema.properties.role,
            permissions: userSummarySchema.properties.permissions,
            distributor: distributorSchema,
            hasChangedTemporaryPassword: { type: 'boolean', example: true },
          },
        },
      },
      example: currentUserExample,
    },
    401: {
      ...errorResponse('Missing or invalid access token', unauthorizedExample),
      additionalProperties: true,
    },
    404: {
      ...errorResponse('User not found', {
        success: false,
        error: { code: 'NOT_FOUND', message: 'User not found' },
      }),
      additionalProperties: true,
    },
  },
};

// Roles & Permissions Schemas
export const listRolesRouteSchema = {
  tags: ['Roles & Permissions'],
  summary: 'List all roles',
  description: 'Returns all roles in the system with permission and user counts.',
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string', example: 'Manager' },
              description: { type: 'string', nullable: true, example: 'Store manager' },
              isSystemRole: { type: 'boolean', example: false },
              status: { type: 'string', example: 'ACTIVE' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
              permissionsCount: { type: 'number', example: 5 },
              usersCount: { type: 'number', example: 2 },
              permissions: { type: 'array', items: { type: 'string' } },
              levels: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', format: 'uuid' },
                    name: { type: 'string' },
                    levelCode: { type: 'string' },
                    sortOrder: { type: 'integer' },
                    qcParameterIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

export const getRoleRouteSchema = {
  tags: ['Roles & Permissions'],
  summary: 'Get role details',
  description: 'Returns detailed information of a role including its full permissions list.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid', description: 'Role ID' },
    },
    required: ['id'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'Manager' },
            description: { type: 'string', nullable: true, example: 'Store manager' },
            isSystemRole: { type: 'boolean', example: false },
            status: { type: 'string', example: 'ACTIVE' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            permissions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  module: { type: 'string', example: 'distributors' },
                  action: { type: 'string', example: 'read' },
                  code: { type: 'string', example: 'distributors.read' },
                },
              },
            },
            levels: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  levelCode: { type: 'string' },
                  sortOrder: { type: 'integer' },
                  qcParameterIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
                },
              },
            },
          },
        },
      },
    },
  },
};

export const createRoleRouteSchema = {
  tags: ['Roles & Permissions'],
  summary: 'Create a new role',
  description: 'Creates a custom role in the system.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', example: 'Sales Supervisor' },
      description: { type: 'string', example: 'Oversees distributor channels' },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'], example: 'ACTIVE' },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            description: { type: 'string', nullable: true },
            status: { type: 'string' },
            isSystemRole: { type: 'boolean' },
            levels: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  levelCode: { type: 'string' },
                  sortOrder: { type: 'integer' },
                },
              },
            },
          },
        },
      },
    },
  },
};

export const updateRoleRouteSchema = {
  tags: ['Roles & Permissions'],
  summary: 'Update role details',
  description: 'Updates a role properties (name, description, status). Renaming system roles is forbidden.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid', description: 'Role ID' },
    },
    required: ['id'],
  },
  body: {
    type: 'object',
    properties: {
      name: { type: 'string', example: 'Manager Renamed' },
      description: { type: 'string', example: 'Updated description' },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'], example: 'ACTIVE' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            description: { type: 'string', nullable: true },
            status: { type: 'string' },
            levels: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  levelCode: { type: 'string' },
                  sortOrder: { type: 'integer' },
                },
              },
            },
          },
        },
      },
    },
  },
};

export const deleteRoleRouteSchema = {
  tags: ['Roles & Permissions'],
  summary: 'Delete a role',
  description: 'Deletes a custom role. System roles cannot be deleted.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid', description: 'Role ID' },
    },
    required: ['id'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            deleted: { type: 'boolean', example: true },
          },
        },
      },
    },
  },
};

export const assignRolePermissionsRouteSchema = {
  tags: ['Roles & Permissions'],
  summary: 'Assign permissions to role',
  description: 'Saves the permissions array mapped to a specific role.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid', description: 'Role ID' },
    },
    required: ['id'],
  },
  body: {
    type: 'object',
    required: ['permissionIds'],
    properties: {
      permissionIds: {
        type: 'array',
        items: { type: 'string', format: 'uuid' },
      },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
          },
        },
      },
    },
  },
};

export const listPermissionsRouteSchema = {
  tags: ['Roles & Permissions'],
  summary: 'List all permissions',
  description: 'Returns all system permissions grouped by modules.',
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              module: { type: 'string', example: 'dashboard' },
              action: { type: 'string', example: 'view' },
              code: { type: 'string', example: 'dashboard.view' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },
  },
};

export const listUsersRouteSchema = {
  tags: ['Team Management'],
  summary: 'List all employees/users',
  description: 'Returns employees with pagination, search, and status filters.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'number', minimum: 1, default: 1 },
      limit: { type: 'number', minimum: 1, default: 10 },
      search: { type: 'string' },
      status: { type: 'string', enum: ['all', 'ACTIVE', 'INACTIVE', 'SUSPENDED'] },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            users: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  firstName: { type: 'string' },
                  lastName: { type: 'string' },
                  name: { type: 'string' },
                  email: { type: 'string' },
                  phone: { type: 'string', nullable: true },
                  role: { type: 'string' },
                  roleId: { type: 'string', format: 'uuid' },
                  employeeId: { type: 'string', nullable: true },
                  isActive: { type: 'boolean' },
                  status: { type: 'string' },
                  isDistributor: { type: 'boolean' },
                  levelCount: { type: 'number' },
                  createdAt: { type: 'string' },
                  updatedAt: { type: 'string' },
                  levelIds: {
                    type: 'array',
                    items: { type: 'string', format: 'uuid' },
                  },
                  levels: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string', format: 'uuid' },
                        name: { type: 'string' },
                        levelCode: { type: 'string' },
                        sortOrder: { type: 'number' },
                        productId: { type: 'string', format: 'uuid' },
                        productName: { type: 'string', nullable: true },
                      },
                    },
                  },
                },
              },
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'number' },
                limit: { type: 'number' },
                total: { type: 'number' },
                totalPages: { type: 'number' },
              },
            },
          },
        },
      },
    },
  },
};

export const getUserRouteSchema = {
  tags: ['Team Management'],
  summary: 'Get employee details',
  description: 'Returns detailed information of an employee including permission overrides.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid', description: 'User ID' },
    },
    required: ['id'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                email: { type: 'string' },
                phone: { type: 'string', nullable: true },
                roleId: { type: 'string', format: 'uuid' },
                role: { type: 'string' },
                employeeId: { type: 'string', nullable: true },
                status: { type: 'string' },
                isActive: { type: 'boolean' },
                levelIds: {
                  type: 'array',
                  items: { type: 'string', format: 'uuid' },
                },
                levels: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string', format: 'uuid' },
                      name: { type: 'string' },
                      levelCode: { type: 'string' },
                      sortOrder: { type: 'number' },
                      productId: { type: 'string', format: 'uuid' },
                      productName: { type: 'string', nullable: true },
                    },
                  },
                },
              },
            },
            role: {
              type: 'object',
              nullable: true,
              properties: {
                id: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
              },
            },
            rolePermissions: {
              type: 'array',
              items: { type: 'string' },
            },
            permissionOverrides: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  permissionId: { type: 'string', format: 'uuid' },
                  code: { type: 'string' },
                  overrideType: { type: 'string' },
                },
              },
            },
            modules: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  permissions: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string', format: 'uuid' },
                        action: { type: 'string' },
                        code: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

export const updateUserRouteSchema = {
  tags: ['Team Management'],
  summary: 'Update employee details and overrides',
  description: 'Saves updates for name, contact details, role, status, and permission overrides array.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid', description: 'User ID' },
    },
    required: ['id'],
  },
  body: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      email: { type: 'string', format: 'email' },
      phone: { type: 'string', nullable: true },
      roleId: { type: 'string', format: 'uuid' },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'] },
      permissionOverrides: {
        type: 'array',
        items: {
          type: 'object',
          required: ['permissionId', 'overrideType'],
          properties: {
            permissionId: { type: 'string', format: 'uuid' },
            overrideType: { type: 'string', enum: ['ALLOW', 'GRANT', 'DENY'] },
          },
        },
      },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
          },
        },
      },
    },
  },
};

export const toggleUserActiveRouteSchema = {
  tags: ['Team Management'],
  summary: 'Toggle employee active status',
  description: 'Toggles status of an employee between ACTIVE and INACTIVE.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid', description: 'User ID' },
    },
    required: ['id'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            status: { type: 'string' },
          },
        },
      },
    },
  },
};

export const changePasswordRouteSchema = {
  tags: ['Authentication'],
  summary: 'Change password',
  description: 'Changes password for the currently authenticated user.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['currentPassword', 'newPassword', 'confirmPassword'],
    properties: {
      currentPassword: { type: 'string', minLength: 1 },
      newPassword: { type: 'string', minLength: 6 },
      confirmPassword: { type: 'string', minLength: 6 },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Password changed successfully.' },
      },
    },
  },
};

export const createDistributorRouteSchema = {
  tags: ['Distributor Management'],
  summary: 'Create distributor',
  description: 'Creates a new distributor profile linked to a User account.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['name', 'email', 'states', 'districts'],
    properties: {
      name: { type: 'string' },
      email: { type: 'string', format: 'email' },
      phone: { type: 'string', nullable: true },
      states: { type: 'array', items: { type: 'string' } },
      districts: { type: 'array', items: { type: 'string' } },
      password: { type: 'string', minLength: 6 },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            distributorId: { type: 'string' },
            userId: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string', nullable: true },
            states: { type: 'array', items: { type: 'string' } },
            districts: { type: 'array', items: { type: 'string' } },
            status: { type: 'string' },
          },
        },
      },
    },
  },
};

export const listDistributorsRouteSchema = {
  tags: ['Distributor Management'],
  summary: 'List distributors',
  description: 'Returns a paginated list of distributors with search and filter parameters.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 10 },
      search: { type: 'string' },
      status: { type: 'string' },
      state: { type: 'string' },
      district: { type: 'string' },
      fromDate: { type: 'string', format: 'date' },
      toDate: { type: 'string', format: 'date' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            distributors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  distributorId: { type: 'string' },
                  userId: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  email: { type: 'string' },
                  phone: { type: 'string', nullable: true },
                  country: { type: 'string' },
                  states: { type: 'array', items: { type: 'string' } },
                  districts: { type: 'array', items: { type: 'string' } },
                  status: { type: 'string' },
                  userStatus: { type: 'string' },
                  createdAt: { type: 'string' },
                  updatedAt: { type: 'string' },
                },
              },
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
              },
            },
          },
        },
      },
    },
  },
};

export const getDistributorRouteSchema = {
  tags: ['Distributor Management'],
  summary: 'Get distributor details',
  description: 'Returns distributor details by ID.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            distributorId: { type: 'string' },
            userId: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string', nullable: true },
            country: { type: 'string' },
            states: { type: 'array', items: { type: 'string' } },
            districts: { type: 'array', items: { type: 'string' } },
            status: { type: 'string' },
            user: {
              type: 'object',
              nullable: true,
              properties: {
                id: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                email: { type: 'string' },
                phone: { type: 'string', nullable: true },
                status: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
};

export const updateDistributorRouteSchema = {
  tags: ['Distributor Management'],
  summary: 'Update distributor',
  description: 'Updates distributor and user profile details.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      email: { type: 'string', format: 'email' },
      phone: { type: 'string', nullable: true },
      states: { type: 'array', items: { type: 'string' } },
      districts: { type: 'array', items: { type: 'string' } },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'] },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
  },
};

export const toggleDistributorActiveRouteSchema = {
  tags: ['Distributor Management'],
  summary: 'Toggle distributor active status',
  description: 'Toggles status between ACTIVE and INACTIVE.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        status: { type: 'string' },
      },
    },
  },
};

export const deleteDistributorRouteSchema = {
  tags: ['Distributor Management'],
  summary: 'Delete distributor',
  description: 'Deletes a distributor and its linked user account.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
  },
};

export const distributorLoginRouteSchema = {
  tags: ['Authentication'],
  summary: 'Distributor login',
  description: 'Logs in a distributor and returns access/refresh tokens.',
  body: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: { type: 'string', format: 'email' },
      password: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' },
            expiresIn: { type: 'string' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                email: { type: 'string' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                role: { type: 'string' },
                permissions: {
                  type: 'array',
                  items: { type: 'string' },
                },
                hasChangedTemporaryPassword: { type: 'boolean' },
              },
            },
            distributor: {
              type: 'object',
              nullable: true,
              properties: {
                id: { type: 'string', format: 'uuid' },
                distributorId: { type: 'string' },
                name: { type: 'string' },
                email: { type: 'string' },
                phone: { type: 'string', nullable: true },
                country: { type: 'string' },
                states: { type: 'array', items: { type: 'string' } },
                districts: { type: 'array', items: { type: 'string' } },
                status: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
};

export const getDistributorProfileRouteSchema = {
  tags: ['Distributor Profile'],
  summary: 'Get distributor profile',
  description: 'Returns current logged in distributor details.',
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            distributorId: { type: 'string' },
            userId: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string', nullable: true },
            country: { type: 'string' },
            states: { type: 'array', items: { type: 'string' } },
            districts: { type: 'array', items: { type: 'string' } },
            status: { type: 'string' },
          },
        },
      },
    },
  },
};

export const updateDistributorProfileRouteSchema = {
  tags: ['Distributor Profile'],
  summary: 'Update distributor profile',
  description: 'Updates profile fields of currently logged in distributor.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      phone: { type: 'string', nullable: true },
      states: { type: 'array', items: { type: 'string' } },
      districts: { type: 'array', items: { type: 'string' } },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
  },
};

// ==========================================
// CATEGORIES SCHEMAS
// ==========================================

export const listCategoriesRouteSchema = {
  tags: ['Categories'],
  summary: 'List categories',
  description: 'Returns a list of categories with pagination, search, and sorting.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 10 },
      search: { type: 'string' },
      sortBy: { type: 'string', enum: ['name', 'createdAt', 'updatedAt'], default: 'name' },
      sortOrder: { type: 'string', enum: ['asc', 'desc'], default: 'asc' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            categories: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  status: { type: 'string' },
                  createdAt: { type: 'string', format: 'date-time' },
                  updatedAt: { type: 'string', format: 'date-time' },
                },
              },
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
              },
            },
          },
        },
      },
    },
  },
};

export const getCategoryRouteSchema = {
  tags: ['Categories'],
  summary: 'Get category details',
  description: 'Returns detailed information of a single category.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            category: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const createCategoryRouteSchema = {
  tags: ['Categories'],
  summary: 'Create category',
  description: 'Creates a new category.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 1 },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            category: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const updateCategoryRouteSchema = {
  tags: ['Categories'],
  summary: 'Update category',
  description: 'Updates category details.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 1 },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            category: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const deleteCategoryRouteSchema = {
  tags: ['Categories'],
  summary: 'Delete category',
  description: 'Deletes a category from the database if not referenced by any product.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
  },
};

// ==========================================
// VARIATIONS SCHEMAS
// ==========================================

export const listVariationsRouteSchema = {
  tags: ['Variations'],
  summary: 'List variations',
  description: 'Returns a list of variations with pagination, search, and sorting.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 10 },
      search: { type: 'string' },
      sortBy: { type: 'string', enum: ['name', 'createdAt', 'updatedAt'], default: 'name' },
      sortOrder: { type: 'string', enum: ['asc', 'desc'], default: 'asc' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            variations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  status: { type: 'string' },
                  createdAt: { type: 'string', format: 'date-time' },
                  updatedAt: { type: 'string', format: 'date-time' },
                },
              },
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
              },
            },
          },
        },
      },
    },
  },
};

export const getVariationRouteSchema = {
  tags: ['Variations'],
  summary: 'Get variation details',
  description: 'Returns detailed information of a single variation.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            variation: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const createVariationRouteSchema = {
  tags: ['Variations'],
  summary: 'Create variation',
  description: 'Creates a new variation.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 1 },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            variation: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const updateVariationRouteSchema = {
  tags: ['Variations'],
  summary: 'Update variation',
  description: 'Updates variation details.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 1 },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            variation: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const deleteVariationRouteSchema = {
  tags: ['Variations'],
  summary: 'Delete variation',
  description: 'Deletes a variation from the database if not referenced by any product.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
  },
};

// ==========================================
// PRODUCTS SCHEMAS
// ==========================================

export const listProductsRouteSchema = {
  tags: ['Products'],
  summary: 'List products',
  description: 'Returns a list of products with pagination, search, and category/variation filters.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 10 },
      search: { type: 'string' },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
      categoryId: { type: 'string', format: 'uuid' },
      variationId: { type: 'string', format: 'uuid' },
      sortBy: { type: 'string', enum: ['skuCode', 'name', 'createdAt', 'updatedAt', 'qty'], default: 'createdAt' },
      sortOrder: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            products: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  skuCode: { type: 'string' },
                  name: { type: 'string' },
                  categoryId: { type: 'string', format: 'uuid' },
                  categoryName: { type: 'string' },
                  variationId: { type: 'string', format: 'uuid', nullable: true },
                  variationName: { type: 'string' },
                  qty: { type: 'integer' },
                  amount: { type: 'number', nullable: true },
                  status: { type: 'string' },
                  createdAt: { type: 'string', format: 'date-time' },
                  updatedAt: { type: 'string', format: 'date-time' },
                },
              },
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
              },
            },
          },
        },
      },
    },
  },
};

export const getProductRouteSchema = {
  tags: ['Products'],
  summary: 'Get product details',
  description: 'Returns detailed information of a single product.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            product: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                skuCode: { type: 'string' },
                name: { type: 'string' },
                categoryId: { type: 'string', format: 'uuid' },
                categoryName: { type: 'string' },
                variationId: { type: 'string', format: 'uuid', nullable: true },
                variationName: { type: 'string' },
                qty: { type: 'integer' },
                amount: { type: 'number', nullable: true },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const createProductRouteSchema = {
  tags: ['Products'],
  summary: 'Create product',
  description: 'Creates a new product and inventory record.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['skuCode', 'name'],
    properties: {
      skuCode: { type: 'string', minLength: 1 },
      name: { type: 'string', minLength: 1 },
      categoryId: { type: 'string', format: 'uuid', nullable: true },
      variationId: { type: 'string', format: 'uuid', nullable: true },
      qty: { type: 'integer', minimum: 0, default: 0 },
      amount: { type: 'number', minimum: 0, nullable: true },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            product: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                skuCode: { type: 'string' },
                name: { type: 'string' },
                categoryId: { type: 'string', format: 'uuid' },
                categoryName: { type: 'string' },
                variationId: { type: 'string', format: 'uuid', nullable: true },
                variationName: { type: 'string' },
                qty: { type: 'integer' },
                amount: { type: 'number', nullable: true },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const updateProductRouteSchema = {
  tags: ['Products'],
  summary: 'Update product',
  description: 'Updates product and nested inventory details.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['skuCode', 'name', 'qty', 'status'],
    properties: {
      skuCode: { type: 'string', minLength: 1 },
      name: { type: 'string', minLength: 1 },
      categoryId: { type: 'string', format: 'uuid', nullable: true },
      variationId: { type: 'string', format: 'uuid', nullable: true },
      qty: { type: 'integer', minimum: 0 },
      amount: { type: 'number', minimum: 0, nullable: true },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            product: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                skuCode: { type: 'string' },
                name: { type: 'string' },
                categoryId: { type: 'string', format: 'uuid' },
                categoryName: { type: 'string' },
                variationId: { type: 'string', format: 'uuid', nullable: true },
                variationName: { type: 'string' },
                qty: { type: 'integer' },
                amount: { type: 'number', nullable: true },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const deleteProductRouteSchema = {
  tags: ['Products'],
  summary: 'Delete product',
  description: 'Deletes product and corresponding inventory details.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
  },
};

export const toggleProductStatusRouteSchema = {
  tags: ['Products'],
  summary: 'Toggle product active status',
  description: 'Toggles status between ACTIVE and INACTIVE.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        status: { type: 'string' },
      },
    },
  },
};

export const getProductDynamicFormRouteSchema = {
  tags: ['Products'],
  summary: 'Get product dynamic form',
  description: 'Returns the full hierarchical sections, fields, options and validation rules for a product.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  querystring: {
    type: 'object',
    properties: {
      includeInactive: { type: 'string', enum: ['true', 'false'] },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            product: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                skuCode: { type: 'string' },
                name: { type: 'string' },
              },
            },
            sections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  sortOrder: { type: 'integer' },
                  status: { type: 'string' },
                  fields: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string', format: 'uuid' },
                        fieldKey: { type: 'string' },
                        label: { type: 'string' },
                        fieldType: { type: 'string' },
                        options: { type: 'array', items: { type: 'string' }, nullable: true },
                        isRequired: { type: 'boolean' },
                        isActive: { type: 'boolean' },
                        sortOrder: { type: 'integer' },
                        groupId: { type: 'string', format: 'uuid', nullable: true },
                      },
                    },
                  },
                  groups: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string', format: 'uuid' },
                        name: { type: 'string' },
                        sortOrder: { type: 'integer' },
                        status: { type: 'string' },
                      },
                    },
                  },
                  children: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        type: { type: 'string' },
                        id: { type: 'string', format: 'uuid' },
                        name: { type: 'string' },
                        sortOrder: { type: 'integer' },
                        status: { type: 'string' },
                        fieldKey: { type: 'string' },
                        label: { type: 'string' },
                        fieldType: { type: 'string' },
                        options: { type: 'array', items: { type: 'string' }, nullable: true },
                        isRequired: { type: 'boolean' },
                        isActive: { type: 'boolean' },
                        groupId: { type: 'string', format: 'uuid', nullable: true },
                        fields: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              id: { type: 'string', format: 'uuid' },
                              fieldKey: { type: 'string' },
                              label: { type: 'string' },
                              fieldType: { type: 'string' },
                              options: { type: 'array', items: { type: 'string' }, nullable: true },
                              isRequired: { type: 'boolean' },
                              isActive: { type: 'boolean' },
                              sortOrder: { type: 'integer' },
                              groupId: { type: 'string', format: 'uuid', nullable: true },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

// ==========================================
// SECTIONS SCHEMAS
// ==========================================

export const listSectionsRouteSchema = {
  tags: ['Dynamic Sections'],
  summary: 'List sections',
  description: 'Returns list of sections with search, pagination, and sorting.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 10 },
      search: { type: 'string' },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
      productId: { type: 'string', format: 'uuid' },
      sortBy: { type: 'string', enum: ['name', 'sortOrder', 'createdAt', 'updatedAt'], default: 'sortOrder' },
      sortOrder: { type: 'string', enum: ['asc', 'desc'], default: 'asc' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            sections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  productId: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  sortOrder: { type: 'integer' },
                  status: { type: 'string' },
                  createdAt: { type: 'string', format: 'date-time' },
                  updatedAt: { type: 'string', format: 'date-time' },
                },
              },
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
              },
            },
          },
        },
      },
    },
  },
};

export const getSectionRouteSchema = {
  tags: ['Dynamic Sections'],
  summary: 'Get section details',
  description: 'Returns section information.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            section: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                productId: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                sortOrder: { type: 'integer' },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const createSectionRouteSchema = {
  tags: ['Dynamic Sections'],
  summary: 'Create section',
  description: 'Creates a new product form section.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['productId', 'name'],
    properties: {
      productId: { type: 'string', format: 'uuid' },
      name: { type: 'string', minLength: 1 },
      sortOrder: { type: 'integer', default: 0 },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            section: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                productId: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                sortOrder: { type: 'integer' },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const updateSectionRouteSchema = {
  tags: ['Dynamic Sections'],
  summary: 'Update section',
  description: 'Updates section details.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['name', 'sortOrder', 'status'],
    properties: {
      name: { type: 'string', minLength: 1 },
      sortOrder: { type: 'integer' },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            section: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                productId: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
                sortOrder: { type: 'integer' },
                status: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const deleteSectionRouteSchema = {
  tags: ['Dynamic Sections'],
  summary: 'Delete section',
  description: 'Deletes a section.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
  },
};

export const toggleSectionStatusRouteSchema = {
  tags: ['Dynamic Sections'],
  summary: 'Toggle section active status',
  description: 'Toggles status between ACTIVE and INACTIVE.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        status: { type: 'string' },
      },
    },
  },
};

// ==========================================
// FIELDS SCHEMAS
// ==========================================

export const listFieldsRouteSchema = {
  tags: ['Dynamic Fields'],
  summary: 'List fields',
  description: 'Returns list of fields with search, pagination, and sorting.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 10 },
      search: { type: 'string' },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
      sectionId: { type: 'string', format: 'uuid' },
      sortBy: { type: 'string', enum: ['label', 'sortOrder', 'createdAt', 'updatedAt'], default: 'sortOrder' },
      sortOrder: { type: 'string', enum: ['asc', 'desc'], default: 'asc' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            fields: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  sectionId: { type: 'string', format: 'uuid' },
                  groupId: { type: 'string', format: 'uuid', nullable: true },
                  fieldKey: { type: 'string' },
                  label: { type: 'string' },
                  fieldType: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' }, nullable: true },
                  isRequired: { type: 'boolean' },
                  isActive: { type: 'boolean' },
                  sortOrder: { type: 'integer' },
                  createdAt: { type: 'string', format: 'date-time' },
                  updatedAt: { type: 'string', format: 'date-time' },
                },
              },
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
              },
            },
          },
        },
      },
    },
  },
};

export const getFieldRouteSchema = {
  tags: ['Dynamic Fields'],
  summary: 'Get field details',
  description: 'Returns field information.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            field: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                sectionId: { type: 'string', format: 'uuid' },
                fieldKey: { type: 'string' },
                label: { type: 'string' },
                fieldType: { type: 'string' },
                options: { type: 'array', items: { type: 'string' }, nullable: true },
                isRequired: { type: 'boolean' },
                isActive: { type: 'boolean' },
                sortOrder: { type: 'integer' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const createFieldRouteSchema = {
  tags: ['Dynamic Fields'],
  summary: 'Create field',
  description: 'Creates a new form field inside a section.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['sectionId', 'label', 'fieldType'],
    properties: {
      sectionId: { type: 'string', format: 'uuid' },
      groupId: { type: 'string', format: 'uuid', nullable: true },
      label: { type: 'string', minLength: 1 },
      fieldType: { type: 'string', enum: ['TEXT', 'NUMBER', 'DROPDOWN', 'CHECKBOX', 'FILE_UPLOAD', 'DATE'] },
      options: { type: 'array', items: { type: 'string' }, nullable: true },
      isRequired: { type: 'boolean', default: false },
      isActive: { type: 'boolean', default: true },
      sortOrder: { type: 'integer', default: 0 },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            field: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                sectionId: { type: 'string', format: 'uuid' },
                fieldKey: { type: 'string' },
                label: { type: 'string' },
                fieldType: { type: 'string' },
                options: { type: 'array', items: { type: 'string' }, nullable: true },
                isRequired: { type: 'boolean' },
                isActive: { type: 'boolean' },
                sortOrder: { type: 'integer' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const updateFieldRouteSchema = {
  tags: ['Dynamic Fields'],
  summary: 'Update field',
  description: 'Updates field details.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['label', 'fieldType', 'isRequired', 'isActive', 'sortOrder'],
    properties: {
      groupId: { type: 'string', format: 'uuid', nullable: true },
      label: { type: 'string', minLength: 1 },
      fieldType: { type: 'string', enum: ['TEXT', 'NUMBER', 'DROPDOWN', 'CHECKBOX', 'FILE_UPLOAD', 'DATE'] },
      options: { type: 'array', items: { type: 'string' }, nullable: true },
      isRequired: { type: 'boolean' },
      isActive: { type: 'boolean' },
      sortOrder: { type: 'integer' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            field: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                sectionId: { type: 'string', format: 'uuid' },
                fieldKey: { type: 'string' },
                label: { type: 'string' },
                fieldType: { type: 'string' },
                options: { type: 'array', items: { type: 'string' }, nullable: true },
                isRequired: { type: 'boolean' },
                isActive: { type: 'boolean' },
                sortOrder: { type: 'integer' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  },
};

export const deleteFieldRouteSchema = {
  tags: ['Dynamic Fields'],
  summary: 'Delete field',
  description: 'Deletes a field.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
  },
};

export const toggleFieldStatusRouteSchema = {
  tags: ['Dynamic Fields'],
  summary: 'Toggle field active status',
  description: 'Toggles status between active and inactive.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        isActive: { type: 'boolean' },
      },
    },
  },
};

// ==========================================
// MEASUREMENTS SCHEMAS
// ==========================================

export const listMeasurementsRouteSchema = {
  tags: ['Measurements'],
  summary: 'List measurements',
  description: 'Returns list of measurements/order line items with search and pagination.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 10 },
      search: { type: 'string' },
      status: { type: 'string' },
      fromDate: { type: 'string', format: 'date' },
      toDate: { type: 'string', format: 'date' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            measurements: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  orderId: { type: 'string', format: 'uuid' },
                  orderNumber: { type: 'string' },
                  date: { type: 'string' },
                  type: { type: 'string', nullable: true },
                  customerName: { type: 'string', nullable: true },
                  contactNo: { type: 'string', nullable: true },
                  distributorName: { type: 'string', nullable: true },
                  channel: { type: 'string' },
                  status: { type: 'string' },
                  assignedTo: { type: 'string', nullable: true },
                  assignedToId: { type: 'string', format: 'uuid', nullable: true },
                  currentLevel: { type: 'string', nullable: true },
                  isLevelInProgress: { type: 'boolean' },
                  canEdit: { type: 'boolean' },
                },
              },
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
              },
            },
          },
        },
      },
    },
  },
};

export const getMeasurementDetailsRouteSchema = {
  tags: ['Measurements'],
  summary: 'Get measurement details',
  description: 'Returns measurement details, history, EAV values and levels tracking status.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          additionalProperties: true,
        },
      },
    },
  },
};

export const getEligibleEmployeesRouteSchema = {
  tags: ['Measurements'],
  summary: 'Get eligible employees',
  description: 'Returns list of employees assigned to the current level of this measurement.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  querystring: {
    type: 'object',
    properties: {
      orderProductId: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              value: { type: 'string', format: 'uuid' },
              label: { type: 'string' },
            },
          },
        },
      },
    },
  },
};

export const assignMeasurementRouteSchema = {
  tags: ['Measurements'],
  summary: 'Assign employee to measurement',
  description: 'Assigns an employee of the current level to start working on the measurement.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['employeeId'],
    properties: {
      employeeId: { type: 'string', format: 'uuid', nullable: true },
      orderProductId: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
  },
};

export const startLevelRouteSchema = {
  tags: ['Measurements'],
  summary: 'Start current level',
  description: 'Marks current level as in progress and records the startedAt timestamp.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    properties: {
      orderProductId: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
  },
};

export const completeLevelRouteSchema = {
  tags: ['Measurements'],
  summary: 'Complete current level',
  description: 'Marks current level complete and moves the measurement workflow to the next level.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    properties: {
      remarks: { type: 'string' },
      orderProductId: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
  },
};

export const createMeasurementRouteSchema = {
  tags: ['Measurements'],
  summary: 'Create a new measurement order',
  description: 'Creates a new measurement order with customer specifications, main products, and optional accessories.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['orderType', 'customer', 'products'],
    properties: {
      channel: { type: 'string', enum: ['DIRECT', 'INDIRECT'], default: 'DIRECT' },
      orderType: { type: 'string', enum: ['NEW', 'REPAIR'] },
      customer: {
        type: 'object',
        required: ['name', 'phone', 'address'],
        properties: {
          name: { type: 'string' },
          email: { type: 'string', nullable: true },
          phone: { type: 'string' },
          address: { type: 'string' },
        },
      },
      products: {
        type: 'array',
        items: {
          type: 'object',
          required: ['productId'],
          properties: {
            productId: { type: 'string', format: 'uuid' },
            quantity: { type: 'integer', default: 1 },
            dynamicFields: {
              type: 'array',
              items: {
                type: 'object',
                required: ['fieldId', 'value'],
                properties: {
                  fieldId: { type: 'string', format: 'uuid' },
                  value: {},
                },
              },
            },
          },
        },
      },
      accessories: {
        type: 'array',
        items: {
          type: 'object',
          required: ['productId'],
          properties: {
            productId: { type: 'string', format: 'uuid' },
            quantity: { type: 'integer', default: 1 },
          },
        },
      },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            orderNumber: { type: 'string' },
            status: { type: 'string' },
          },
        },
      },
    },
  },
};

export const searchCustomersRouteSchema = {
  tags: ['Measurements'],
  summary: 'Search previous customer measurements',
  description: 'Searches through previous customer measurements matching a name/phone query.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      q: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              orderId: { type: 'string', format: 'uuid' },
              measurementId: { type: 'string' },
              doctorName: { type: 'string', nullable: true },
              contactNumber: { type: 'string', nullable: true },
              date: { type: 'string' },
              productSummary: { type: 'string', nullable: true },
            },
          },
        },
      },
    },
  },
};

export const getMeasurementFormDetailsRouteSchema = {
  tags: ['Measurements'],
  summary: 'Get details for autofilling order form',
  description: 'Retrieves customer info, products, and dynamic field values from a past measurement for autofill.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            orderType: { type: 'string', enum: ['NEW', 'REPAIR'] },
            customer: {
              type: 'object',
              nullable: true,
              properties: {
                name: { type: 'string', nullable: true },
                email: { type: 'string', nullable: true },
                phone: { type: 'string', nullable: true },
                address: { type: 'string', nullable: true },
              }
            },
            products: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string', format: 'uuid' },
                  quantity: { type: 'integer' },
                  dynamicFields: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        fieldId: { type: 'string', format: 'uuid' },
                        value: {},
                      },
                    },
                  },
                },
              },
            },
            accessories: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string', format: 'uuid' },
                  quantity: { type: 'integer' },
                },
              },
            },
          },
        },
      },
    },
  },
};

export const getDashboardAnalyticsRouteSchema = {
  tags: ['Dashboard'],
  summary: 'Get dashboard analytics and KPI metrics',
  description: 'Returns real-time aggregated metrics for the dashboard page (KPIs, volume chart, sales channels).',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      year: { type: 'string' },
      month: { type: 'string' },
      fromDate: { type: 'string' },
      toDate: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            kpis: {
              type: 'object',
              properties: {
                totalMeasurements: { type: 'integer' },
                activeDistributors: { type: 'integer' },
                pendingOrders: { type: 'integer' },
                qcPass: { type: 'integer' },
              },
            },
            volumeChart: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  volume: { type: 'integer' },
                },
              },
            },
            salesChannels: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  value: { type: 'integer' },
                  color: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  },
};

export const revertMeasurementRouteSchema = {
  tags: ['Measurements'],
  summary: 'Revert measurement back to technician workflow',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
    required: ['id'],
  },
  body: {
    type: 'object',
    properties: {
      remarks: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: { type: 'object', additionalProperties: true },
      },
    },
  },
};
