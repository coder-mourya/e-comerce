export const adminLoginSwaggerSchema = {
  tags: ['Auth'],
  summary: 'Admin Login',
  description: 'Authenticate Super Admin with email and password.',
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
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          additionalProperties: true,
          properties: {
            user: {
              type: 'object',
              additionalProperties: true,
            },
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' },
            expiresIn: { type: 'string' },
            permissions: {
              type: 'array',
              items: { type: 'string' },
            },
          },
        },
      },
    },
  },
};

export const adminRefreshSwaggerSchema = {
  tags: ['Auth'],
  summary: 'Refresh Admin Token',
  body: {
    type: 'object',
    required: ['refreshToken'],
    properties: {
      refreshToken: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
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

export const adminLogoutSwaggerSchema = {
  tags: ['Auth'],
  summary: 'Admin Logout',
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object', additionalProperties: true },
      },
    },
  },
};
