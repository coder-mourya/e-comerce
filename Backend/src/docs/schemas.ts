/** Reusable OpenAPI component schemas and examples for Swagger. */

export const errorEnvelopeSchema = {
  type: 'object',
  required: ['success', 'error'],
  properties: {
    success: { type: 'boolean', enum: [false], example: false },
    error: {
      type: 'object',
      required: ['code', 'message'],
      properties: {
        code: { type: 'string', example: 'VALIDATION_ERROR' },
        message: { type: 'string', example: 'Request validation failed' },
        details: {
          description: 'Optional structured validation or error details',
          nullable: true,
        },
      },
    },
  },
} as const;

export const paginationMetaSchema = {
  type: 'object',
  properties: {
    page: { type: 'integer', example: 1 },
    limit: { type: 'integer', example: 20 },
    total: { type: 'integer', example: 150 },
  },
} as const;

export const userSummarySchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid', example: '03b90244-cd3a-40a2-b42b-8bfb402e99ef' },
    email: { type: 'string', format: 'email', example: 'admin@yopmail.com' },
    firstName: { type: 'string', nullable: true, example: 'System' },
    lastName: { type: 'string', nullable: true, example: 'Admin' },
    role: {
      type: 'string',
      example: 'ADMIN',
      enum: ['ADMIN', 'SUB_ADMIN', 'DISTRIBUTOR', 'TECHNICIAN', 'QC'],
    },
    permissions: {
      type: 'array',
      items: { type: 'string' },
      example: ['users:manage', 'distributors:manage', 'orders:manage'],
    },
    hasChangedTemporaryPassword: {
      type: 'boolean',
      example: true,
    },
  },
} as const;

export const distributorSchema = {
  type: 'object',
  nullable: true,
  properties: {
    id: { type: 'string', format: 'uuid', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
    userId: { type: 'string', format: 'uuid', example: '03b90244-cd3a-40a2-b42b-8bfb402e99ef' },
    storeName: { type: 'string', nullable: true, example: 'Demo Optical Store' },
    mobile: { type: 'string', nullable: true, example: '+919999999999' },
    address: { type: 'string', nullable: true, example: '123 Demo Street' },
    salesChannel: { type: 'string', nullable: true, example: 'retail' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
} as const;

export const authTokensDataSchema = {
  type: 'object',
  required: ['accessToken', 'refreshToken', 'expiresIn', 'user'],
  properties: {
    accessToken: {
      type: 'string',
      description: 'JWT access token (short-lived)',
      example:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwM2I5MDI0NC1jZDNhLTQwYTItYjQyYi04YmZiNDAyZTk5ZWYiLCJlbWFpbCI6ImFkbWluQHBkY2hlY2tlci5sb2NhbCIsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc4Mjk3MjA2NCwiZXhwIjoxNzgyOTcyOTY0fQ.example',
    },
    refreshToken: {
      type: 'string',
      description: 'Opaque refresh token — store securely; used to obtain new access tokens',
      example: 'a12b61c1f76daf7149b54c28ee3496938bd3f129940daacde8e97915362ee1fa',
    },
    expiresIn: {
      type: 'string',
      description: 'Access token lifetime',
      example: '15m',
    },
    user: userSummarySchema,
  },
} as const;

export const loginSuccessExample = {
  success: true,
  data: {
    accessToken:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwM2I5MDI0NC1jZDNhLTQwYTItYjQyYi04YmZiNDAyZTk5ZWYiLCJlbWFpbCI6ImFkbWluQHBkY2hlY2tlci5sb2NhbCIsInJvbGUiOiJBRE1JTiIsInBlcm1pc3Npb25zIjpbInVzZXJzOm1hbmFnZSJdLCJpYXQiOjE3ODI5NzIwNjQsImV4cCI6MTc4Mjk3Mjk2NH0.example',
    refreshToken: 'a12b61c1f76daf7149b54c28ee3496938bd3f129940daacde8e97915362ee1fa',
    expiresIn: '15m',
    user: {
      id: '03b90244-cd3a-40a2-b42b-8bfb402e99ef',
      email: 'admin@yopmail.com',
      firstName: 'System',
      lastName: 'Admin',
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
    },
  },
};

export const invalidCredentialsExample = {
  success: false,
  error: {
    code: 'INVALID_CREDENTIALS',
    message: 'Invalid email or password',
  },
};

export const validationErrorExample = {
  success: false,
  error: {
    code: 'VALIDATION_ERROR',
    message: 'Request validation failed',
    details: {
      formErrors: [],
      fieldErrors: {
        email: ['Invalid email'],
        password: ['String must contain at least 8 character(s)'],
      },
    },
  },
};

export const unauthorizedExample = {
  success: false,
  error: {
    code: 'UNAUTHORIZED',
    message: 'Invalid or expired access token',
  },
};

export function successEnvelope(dataSchema: Record<string, unknown>, example: unknown) {
  return {
    type: 'object',
    required: ['success', 'data'],
    additionalProperties: true,
    properties: {
      success: { type: 'boolean', enum: [true], example: true },
      data: dataSchema,
      meta: paginationMetaSchema,
    },
    example,
  };
}

export function errorResponse(description: string, example: unknown) {
  return {
    description,
    ...errorEnvelopeSchema,
    example,
  };
}
