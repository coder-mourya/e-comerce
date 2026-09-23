/**
 * Fastify OpenAPI / Swagger route schemas for Website Admin & E-Commerce catalog APIs.
 * Separated into a dedicated schema file to maintain clean architecture and section-wise Swagger UI docs.
 */

const security = [{ bearerAuth: [] }];

// ==========================================
// 1. WEBSITE ADMIN - WEBSITES
// ==========================================

export const getWebsitesSchema = {
  tags: ['Website Admin - Websites'],
  summary: 'List all websites',
  description: 'Retrieves all website instances with stats (counts for subadmins, customers, products, orders).',
  security,
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: true,
          },
        },
      },
    },
  },
};

export const createWebsiteSchema = {
  tags: ['Website Admin - Websites'],
  summary: 'Create website',
  description: 'Creates a new website instance with default settings.',
  security,
  body: {
    type: 'object',
    required: ['name', 'code'],
    properties: {
      name: { type: 'string', example: 'Dental Store India' },
      code: { type: 'string', example: 'dental-in' },
      domain: { type: 'string', nullable: true, example: 'dentalstore.in' },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'], default: 'ACTIVE' },
      supportEmail: { type: 'string', nullable: true, example: 'support@dentalstore.in' },
      supportPhone: { type: 'string', nullable: true, example: '+919876543210' },
      currency: { type: 'string', default: 'INR' },
    },
  },
  response: {
    201: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Website created successfully' },
        data: {
          type: 'object',
          additionalProperties: true,
        },
      },
    },
  },
};

export const getWebsiteByIdSchema = {
  tags: ['Website Admin - Websites'],
  summary: 'Get website details',
  description: 'Retrieves single website metadata along with configured dynamic key-value settings.',
  security,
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

export const updateWebsiteSchema = {
  tags: ['Website Admin - Websites'],
  summary: 'Update website details',
  description: 'Updates website metadata such as domain, status, support contacts, or currency.',
  security,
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
      code: { type: 'string' },
      domain: { type: 'string', nullable: true },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'] },
      logoUrl: { type: 'string', nullable: true },
      supportEmail: { type: 'string', nullable: true },
      supportPhone: { type: 'string', nullable: true },
      currency: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Website updated successfully' },
        data: { type: 'object', additionalProperties: true },
      },
    },
  },
};

export const updateWebsiteSettingSchema = {
  tags: ['Website Admin - Websites'],
  summary: 'Set dynamic website setting',
  description: 'Creates or updates a key-value setting for the website.',
  security,
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['key', 'value'],
    properties: {
      key: { type: 'string', example: 'TAX_RATE' },
      value: { example: 18 },
    },
  },
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Setting updated successfully' },
        data: { type: 'object', additionalProperties: true },
      },
    },
  },
};

// ==========================================
// 2. WEBSITE ADMIN - PREFERENCES
// ==========================================

export const getAdminPreferenceSchema = {
  tags: ['Website Admin - Preferences'],
  summary: 'Get admin location preference',
  description: 'Retrieves the main admin active location preference (EXISTING_ADMIN vs WEBSITE_ADMIN).',
  security,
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

export const updateAdminPreferenceSchema = {
  tags: ['Website Admin - Preferences'],
  summary: 'Update admin location preference',
  description: 'Updates and persists the active admin system location preference.',
  security,
  body: {
    type: 'object',
    properties: {
      lastLocation: { type: 'string', enum: ['EXISTING_ADMIN', 'WEBSITE_ADMIN'] },
      lastSelectedWebsiteId: { type: 'string', format: 'uuid', nullable: true },
    },
  },
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Preference updated successfully' },
        data: { type: 'object', additionalProperties: true },
      },
    },
  },
};

// ==========================================
// 3. WEBSITE ADMIN - SUBADMINS
// ==========================================

export const getSubadminsSchema = {
  tags: ['Website Admin - Subadmins'],
  summary: 'List subadmins',
  description: 'Lists all subadmin accounts for the active website.',
  security,
  querystring: {
    type: 'object',
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: true,
          },
        },
      },
    },
  },
};

export const createSubadminSchema = {
  tags: ['Website Admin - Subadmins'],
  summary: 'Create subadmin',
  description: 'Creates a website subadmin, hashes credentials, generates temporary password, and sends welcome email.',
  security,
  body: {
    type: 'object',
    required: ['websiteId', 'name', 'email'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      name: { type: 'string', example: 'Subadmin Name' },
      email: { type: 'string', format: 'email', example: 'subadmin@example.com' },
      phone: { type: 'string', nullable: true, example: '+919876543210' },
    },
  },
  response: {
    201: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Subadmin created successfully' },
        data: {
          type: 'object',
          additionalProperties: true,
        },
      },
    },
  },
};

export const updateSubadminStatusSchema = {
  tags: ['Website Admin - Subadmins'],
  summary: 'Update subadmin status',
  description: 'Toggles subadmin status between ACTIVE, INACTIVE, or SUSPENDED.',
  security,
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['status'],
    properties: {
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'] },
    },
  },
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

export const subadminLoginSchema = {
  tags: ['Website Admin - Subadmins'],
  summary: 'Subadmin direct login',
  description: 'Authenticates website subadmin and returns signed JWT access token.',
  body: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: { type: 'string', format: 'email', example: 'subadmin@example.com' },
      password: { type: 'string', example: 'Sub@123456!9' },
      websiteId: { type: 'string', format: 'uuid' },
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

// ==========================================
// 4. WEBSITE ADMIN - CATEGORIES
// ==========================================

export const listCategoriesSchema = {
  tags: ['Website Admin - Categories'],
  summary: 'List categories tree & flat list',
  description: 'Retrieves categories tree hierarchy and flat filterable list for website.',
  security,
  querystring: {
    type: 'object',
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      isVisible: { type: 'boolean' },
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
            flat: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: true,
              },
            },
            tree: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: true,
              },
            },
          },
        },
      },
    },
  },
};

export const createCategorySchema = {
  tags: ['Website Admin - Categories'],
  summary: 'Create category',
  description: 'Creates a new category with slug auto-generation, parent assignment, display ordering, and SEO fields.',
  security,
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      parentId: { type: 'string', format: 'uuid', nullable: true },
      name: { type: 'string', example: 'Dental Loupes' },
      slug: { type: 'string', example: 'dental-loupes' },
      description: { type: 'string', nullable: true },
      imageUrl: { type: 'string', nullable: true },
      sortOrder: { type: 'number', default: 0 },
      isVisible: { type: 'boolean', default: true },
      seoTitle: { type: 'string', nullable: true },
      seoDescription: { type: 'string', nullable: true },
    },
  },
  response: {
    201: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object', additionalProperties: true },
      },
    },
  },
};

export const getCategoryByIdSchema = {
  tags: ['Website Admin - Categories'],
  summary: 'Get category by ID',
  description: 'Retrieves detailed category with parent, sub-categories, and product count.',
  security,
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
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object', additionalProperties: true },
      },
    },
  },
};

export const updateCategorySchema = {
  tags: ['Website Admin - Categories'],
  summary: 'Update category',
  description: 'Updates category attributes, parent hierarchy, image, or SEO fields.',
  security,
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
      slug: { type: 'string' },
      parentId: { type: 'string', format: 'uuid', nullable: true },
      description: { type: 'string', nullable: true },
      imageUrl: { type: 'string', nullable: true },
      sortOrder: { type: 'number' },
      isVisible: { type: 'boolean' },
      seoTitle: { type: 'string', nullable: true },
      seoDescription: { type: 'string', nullable: true },
    },
  },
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

export const deleteCategorySchema = {
  tags: ['Website Admin - Categories'],
  summary: 'Delete category',
  description: 'Deletes category and resets parentId for any child subcategories to top-level.',
  security,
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

// ==========================================
// 5. WEBSITE ADMIN - PRODUCTS
// ==========================================

export const listProductsSchema = {
  tags: ['Website Admin - Products'],
  summary: 'List catalog products',
  description: 'Filterable product list by category, status (DRAFT/ACTIVE/ARCHIVED), search query, with pagination.',
  security,
  querystring: {
    type: 'object',
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      categoryId: { type: 'string', format: 'uuid' },
      status: { type: 'string', enum: ['DRAFT', 'ACTIVE', 'ARCHIVED'] },
      search: { type: 'string' },
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 20 },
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
            items: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: true,
              },
            },
            meta: {
              type: 'object',
              additionalProperties: true,
            },
          },
        },
      },
    },
  },
};

export const createProductSchema = {
  tags: ['Website Admin - Products'],
  summary: 'Create product with options & variants',
  description: 'Creates base product along with specification JSON, product options, matrix SKU variants, and gallery images.',
  security,
  body: {
    type: 'object',
    required: ['title'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      categoryId: { type: 'string', format: 'uuid', nullable: true },
      title: { type: 'string', example: 'Ergonomic TTL Loupe' },
      slug: { type: 'string', example: 'ergonomic-ttl-loupe' },
      brand: { type: 'string', nullable: true, example: 'i-Mag Optics' },
      description: { type: 'string', nullable: true },
      specifications: { type: 'object', nullable: true, example: { Magnification: '3.5x' } },
      basePrice: { type: 'number', example: 25000 },
      compareAtPrice: { type: 'number', nullable: true },
      sku: { type: 'string', nullable: true, example: 'LOUPE-35X' },
      status: { type: 'string', enum: ['DRAFT', 'ACTIVE', 'ARCHIVED'], default: 'DRAFT' },
      isVisible: { type: 'boolean', default: true },
      isFeatured: { type: 'boolean', default: false },
      options: { type: 'array', items: { type: 'object' } },
      variants: { type: 'array', items: { type: 'object' } },
      images: { type: 'array', items: { type: 'object' } },
    },
  },
  response: {
    201: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object', additionalProperties: true },
      },
    },
  },
};

export const getProductByIdSchema = {
  tags: ['Website Admin - Products'],
  summary: 'Get product details',
  description: 'Retrieves complete product record with specifications, full option tree, variants matrix, and images.',
  security,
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
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object', additionalProperties: true },
      },
    },
  },
};

export const updateProductSchema = {
  tags: ['Website Admin - Products'],
  summary: 'Update product details',
  description: 'Updates product fields, specification JSON, options matrix, variants, or gallery images.',
  security,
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
      title: { type: 'string' },
      slug: { type: 'string' },
      categoryId: { type: 'string', format: 'uuid', nullable: true },
      brand: { type: 'string', nullable: true },
      description: { type: 'string', nullable: true },
      specifications: { type: 'object', nullable: true },
      basePrice: { type: 'number' },
      compareAtPrice: { type: 'number', nullable: true },
      sku: { type: 'string', nullable: true },
      status: { type: 'string', enum: ['DRAFT', 'ACTIVE', 'ARCHIVED'] },
      isVisible: { type: 'boolean' },
      isFeatured: { type: 'boolean' },
      options: { type: 'array', items: { type: 'object' } },
      variants: { type: 'array', items: { type: 'object' } },
      images: { type: 'array', items: { type: 'object' } },
    },
  },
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

export const deleteProductSchema = {
  tags: ['Website Admin - Products'],
  summary: 'Delete product',
  description: 'Deletes product record along with associated variants, options, and gallery images.',
  security,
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

// ==========================================
// 6. E-COMMERCE STOREFRONT (PUBLIC)
// ==========================================

export const getPublicProductsSchema = {
  tags: ['E-Commerce Storefront'],
  summary: 'Public storefront product catalog',
  description: 'Public endpoint listing active products filterable by website, category, price range, brand, or search.',
  querystring: {
    type: 'object',
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      websiteCode: { type: 'string', example: 'dental-in' },
      categoryId: { type: 'string', format: 'uuid' },
      categorySlug: { type: 'string' },
      brand: { type: 'string' },
      minPrice: { type: 'number' },
      maxPrice: { type: 'number' },
      search: { type: 'string' },
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 20 },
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
            items: { type: 'array', items: { type: 'object', additionalProperties: true } },
            meta: { type: 'object', additionalProperties: true },
          },
        },
      },
    },
  },
};

export const getPublicProductBySlugSchema = {
  tags: ['E-Commerce Storefront'],
  summary: 'Public storefront product details by slug',
  description: 'Public endpoint retrieving detailed product details, variant tree, and image gallery for storefront detail page.',
  params: {
    type: 'object',
    required: ['slug'],
    properties: {
      slug: { type: 'string', example: 'ergonomic-ttl-loupe' },
    },
  },
  querystring: {
    type: 'object',
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      websiteCode: { type: 'string', example: 'dental-in' },
    },
  },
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

// ==========================================
// 7. WEBSITE ADMIN - STORAGE
// ==========================================

export const uploadStorageImageSchema = {
  tags: ['Website Admin - Storage'],
  summary: 'Upload image to MinIO object storage',
  description: 'Accepts multipart/form-data image file upload, validates format and size, uploads to MinIO bucket, and returns public URL and key.',
  security,
  consumes: ['multipart/form-data'],
  response: {
    201: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          additionalProperties: true,
          properties: {
            url: { type: 'string', example: 'https://minioapi.appadvent.in/i-mag/products/abc123.webp' },
            key: { type: 'string', example: 'products/abc123.webp' },
          },
        },
      },
    },
  },
};

export const deleteStorageImageSchema = {
  tags: ['Website Admin - Storage'],
  summary: 'Delete image from MinIO object storage',
  description: 'Deletes an object from MinIO using its stored object key.',
  security,
  body: {
    type: 'object',
    required: ['key'],
    properties: {
      key: { type: 'string', example: 'products/abc123.webp' },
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
            deleted: { type: 'boolean', example: true },
            key: { type: 'string', example: 'products/abc123.webp' },
          },
        },
      },
    },
  },
};

// ==========================================
// 8. WEBSITE ADMIN - INVENTORY
// ==========================================

export const listInventorySchema = {
  tags: ['Website Admin - Inventory'],
  summary: 'List website inventory items',
  description: 'Retrieves filterable list of inventory items with product & variant details, stock levels, and low-stock alerts.',
  security,
  querystring: {
    type: 'object',
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      productId: { type: 'string', format: 'uuid' },
      search: { type: 'string', example: 'loupe' },
      lowStockOnly: { type: 'boolean', example: true },
      page: { type: 'integer', example: 1 },
      limit: { type: 'integer', example: 20 },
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
            items: { type: 'array', items: { type: 'object', additionalProperties: true } },
            meta: { type: 'object', additionalProperties: true },
          },
        },
      },
    },
  },
};

export const getLowStockInventorySchema = {
  tags: ['Website Admin - Inventory'],
  summary: 'Get low-stock items below threshold',
  description: 'Retrieves all inventory records where quantity is at or below the low stock threshold for active alerts.',
  security,
  querystring: {
    type: 'object',
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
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
            count: { type: 'integer', example: 3 },
            items: { type: 'array', items: { type: 'object', additionalProperties: true } },
          },
        },
      },
    },
  },
};

export const adjustStockSchema = {
  tags: ['Website Admin - Inventory'],
  summary: 'Perform manual stock adjustment',
  description: 'Adjusts stock quantity (STOCK_IN, STOCK_OUT, ADJUSTMENT) and writes an immutable audit log entry.',
  security,
  body: {
    type: 'object',
    required: ['websiteId', 'productId', 'changeType', 'quantityDelta', 'note'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      productId: { type: 'string', format: 'uuid' },
      variantId: { type: 'string', format: 'uuid', nullable: true },
      changeType: {
        type: 'string',
        enum: ['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT', 'ORDER_RESERVATION', 'ORDER_FULFILLMENT', 'ORDER_CANCELLATION', 'RETURN_RESTOCK'],
        example: 'STOCK_IN',
      },
      quantityDelta: { type: 'integer', example: 50 },
      lowStockThreshold: { type: 'integer', example: 5 },
      trackQuantity: { type: 'boolean', example: true },
      allowBackorder: { type: 'boolean', example: false },
      backorderLimit: { type: 'integer', example: 10, nullable: true },
      note: { type: 'string', example: 'Received fresh stock from supplier' },
    },
  },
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

export const getInventoryLogsSchema = {
  tags: ['Website Admin - Inventory'],
  summary: 'Get stock audit trail history',
  description: 'Retrieves filterable immutable audit trail logs of stock movements.',
  security,
  querystring: {
    type: 'object',
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      inventoryId: { type: 'string', format: 'uuid' },
      productId: { type: 'string', format: 'uuid' },
      changeType: { type: 'string', example: 'STOCK_IN' },
      page: { type: 'integer', example: 1 },
      limit: { type: 'integer', example: 20 },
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
            items: { type: 'array', items: { type: 'object', additionalProperties: true } },
            meta: { type: 'object', additionalProperties: true },
          },
        },
      },
    },
  },
};

// ==========================================
// 9. STOREFRONT & ADMIN - CUSTOMERS
// ==========================================

export const sendOtpSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Account'],
  summary: 'Request Mobile OTP',
  description: 'Sends a 6-digit OTP to the customer mobile number (valid for 5 minutes).',
  body: {
    type: 'object',
    required: ['mobileNumber'],
    properties: {
      mobileNumber: { type: 'string', example: '9876543210' },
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
          properties: {
            mobileNumber: { type: 'string', example: '9876543210' },
            otp: { type: 'string', example: '123456' },
            expiresIn: { type: 'integer', example: 300 },
          },
        },
      },
    },
  },
};

export const verifyOtpSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Account'],
  summary: 'Verify Mobile OTP',
  description: 'Verifies the 6-digit OTP from Redis. If existing user, returns access token; if new user, returns signupToken.',
  body: {
    type: 'object',
    required: ['mobileNumber', 'otp'],
    properties: {
      mobileNumber: { type: 'string', example: '9876543210' },
      otp: { type: 'string', example: '123456' },
    },
  },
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

export const otpSignupSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Account'],
  summary: 'Complete Customer Registration (New Users)',
  description: 'Submits signup details after OTP verification using verified signupToken.',
  body: {
    type: 'object',
    required: ['signupToken', 'websiteId', 'firstName', 'email'],
    properties: {
      signupToken: { type: 'string' },
      websiteId: { type: 'string', format: 'uuid' },
      firstName: { type: 'string', example: 'Rahul' },
      lastName: { type: 'string', example: 'Sharma' },
      email: { type: 'string', example: 'rahul.sharma@example.com' },
    },
  },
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

export const getCustomerProfileSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Account'],
  summary: 'Get active customer profile & address book',
  security,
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

export const updateCustomerProfileSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Account'],
  summary: 'Update active customer profile details',
  security,
  body: {
    type: 'object',
    properties: {
      firstName: { type: 'string', example: 'Rahul' },
      lastName: { type: 'string', example: 'Sharma' },
      phone: { type: 'string', example: '+919876543210' },
    },
  },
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

export const listCustomerAddressesSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Account'],
  summary: 'List saved customer shipping/billing addresses',
  security,
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'array', items: { type: 'object', additionalProperties: true } },
      },
    },
  },
};

export const createCustomerAddressSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Account'],
  summary: 'Add new address to customer address book',
  security,
  body: {
    type: 'object',
    required: ['fullName', 'phone', 'addressLine1', 'city', 'state', 'postalCode'],
    properties: {
      fullName: { type: 'string', example: 'Rahul Sharma' },
      phone: { type: 'string', example: '+919876543210' },
      addressLine1: { type: 'string', example: 'Flat 402, Sunshine Apartments' },
      addressLine2: { type: 'string', example: 'MG Road' },
      city: { type: 'string', example: 'Bengaluru' },
      state: { type: 'string', example: 'Karnataka' },
      postalCode: { type: 'string', example: '560001' },
      country: { type: 'string', example: 'India' },
      addressType: { type: 'string', enum: ['SHIPPING', 'BILLING', 'BOTH'], example: 'BOTH' },
      isDefault: { type: 'boolean', example: true },
    },
  },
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

export const updateCustomerAddressSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Account'],
  summary: 'Update existing saved address',
  security,
  body: {
    type: 'object',
    required: ['fullName', 'phone', 'addressLine1', 'city', 'state', 'postalCode'],
    properties: {
      fullName: { type: 'string', example: 'Rahul Sharma' },
      phone: { type: 'string', example: '+919876543210' },
      addressLine1: { type: 'string', example: 'Flat 402, Sunshine Apartments' },
      addressLine2: { type: 'string', example: 'MG Road' },
      city: { type: 'string', example: 'Bengaluru' },
      state: { type: 'string', example: 'Karnataka' },
      postalCode: { type: 'string', example: '560001' },
      country: { type: 'string', example: 'India' },
      addressType: { type: 'string', enum: ['SHIPPING', 'BILLING', 'BOTH'], example: 'BOTH' },
      isDefault: { type: 'boolean', example: true },
    },
  },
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

export const deleteCustomerAddressSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Account'],
  summary: 'Delete saved address from address book',
  security,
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

export const listAdminCustomersSwaggerSchema = {
  tags: ['Website Admin - Customers'],
  summary: 'List website registered customers',
  security,
  querystring: {
    type: 'object',
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      search: { type: 'string', example: 'Rahul' },
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'BLOCKED'], example: 'ACTIVE' },
      page: { type: 'integer', example: 1 },
      limit: { type: 'integer', example: 20 },
    },
  },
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

export const getAdminCustomerByIdSwaggerSchema = {
  tags: ['Website Admin - Customers'],
  summary: 'Get customer details & address book',
  security,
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

export const updateAdminCustomerStatusSwaggerSchema = {
  tags: ['Website Admin - Customers'],
  summary: 'Block / Unblock customer account status',
  security,
  body: {
    type: 'object',
    required: ['status'],
    properties: {
      status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'BLOCKED'], example: 'BLOCKED' },
    },
  },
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

// ==========================================
// 10. STOREFRONT - CART & GUEST CART MERGING
// ==========================================

export const getCustomerCartSwaggerSchema = {
  tags: ['E-Commerce Storefront - Cart & Guest Cart Merging'],
  summary: 'Get customer shopping cart',
  security,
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

export const addCartItemSwaggerSchema = {
  tags: ['E-Commerce Storefront - Cart & Guest Cart Merging'],
  summary: 'Add item to customer cart',
  security,
  body: {
    type: 'object',
    required: ['productId'],
    properties: {
      productId: { type: 'string', format: 'uuid' },
      variantId: { type: 'string', format: 'uuid' },
      quantity: { type: 'integer', example: 1 },
    },
  },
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

export const updateCartItemSwaggerSchema = {
  tags: ['E-Commerce Storefront - Cart & Guest Cart Merging'],
  summary: 'Update cart line item quantity',
  security,
  body: {
    type: 'object',
    required: ['quantity'],
    properties: {
      quantity: { type: 'integer', example: 2 },
    },
  },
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

export const removeCartItemSwaggerSchema = {
  tags: ['E-Commerce Storefront - Cart & Guest Cart Merging'],
  summary: 'Remove item from customer cart',
  security,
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

export const mergeCustomerCartSwaggerSchema = {
  tags: ['E-Commerce Storefront - Cart & Guest Cart Merging'],
  summary: 'Merge local guest cart into authenticated customer cart',
  description: 'Validates local guest cart items against PostgreSQL database inventory and stock rules, combining quantities with existing customer cart.',
  security,
  body: {
    type: 'object',
    required: ['items'],
    properties: {
      items: {
        type: 'array',
        items: {
          type: 'object',
          required: ['productId'],
          properties: {
            productId: { type: 'string', format: 'uuid' },
            variantId: { type: 'string', format: 'uuid' },
            quantity: { type: 'integer', example: 2 },
          },
        },
      },
    },
  },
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

// ==========================================
// 12. STOREFRONT & ADMIN - CHECKOUT, ORDERS & PAYMENTS
// ==========================================

export const checkoutCalculateSwaggerSchema = {
  tags: ['E-Commerce Storefront - Checkout & Orders'],
  summary: 'Calculate Checkout Totals & Tax',
  description: 'Calculates subtotal, shipping, 18% estimated GST tax, and net payable amount server-side.',
  body: {
    type: 'object',
    required: ['items'],
    properties: {
      items: {
        type: 'array',
        items: {
          type: 'object',
          required: ['productId'],
          properties: {
            productId: { type: 'string', format: 'uuid' },
            variantId: { type: 'string', format: 'uuid' },
            quantity: { type: 'integer', example: 1 },
          },
        },
      },
      couponCode: { type: 'string', example: 'WELCOME10' },
      useWallet: { type: 'boolean', example: false },
    },
  },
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

export const createOrderSwaggerSchema = {
  tags: ['E-Commerce Storefront - Checkout & Orders'],
  summary: 'Create Order with Historical Snapshots',
  description: 'Locks inventory, creates order, stores raw JSON item & address snapshots, and initializes status history.',
  body: {
    type: 'object',
    required: ['customerEmail', 'customerPhone', 'shippingAddress'],
    properties: {
      customerEmail: { type: 'string', example: 'customer@example.com' },
      customerPhone: { type: 'string', example: '9876543210' },
      paymentMethod: { type: 'string', example: 'RAZORPAY' },
      shippingAddress: {
        type: 'object',
        required: ['fullName', 'phone', 'addressLine1', 'city', 'state', 'postalCode'],
        properties: {
          fullName: { type: 'string', example: 'Ajay Kumar' },
          phone: { type: 'string', example: '9876543210' },
          addressLine1: { type: 'string', example: '123 Clinic Road' },
          city: { type: 'string', example: 'Delhi' },
          state: { type: 'string', example: 'Delhi' },
          postalCode: { type: 'string', example: '110001' },
          country: { type: 'string', example: 'India' },
        },
      },
    },
  },
  response: {
    201: {
      type: 'object',
      additionalProperties: true,
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object', additionalProperties: true },
      },
    },
  },
};

export const getOrdersSwaggerSchema = {
  tags: ['E-Commerce Website Admin - Order Management'],
  summary: 'List Website Admin Orders',
  security,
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

export const getOrderByIdSwaggerSchema = {
  tags: ['E-Commerce Website Admin - Order Management'],
  summary: 'Get Order Detail with Historical Snapshots',
  security,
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

export const updateOrderStatusSwaggerSchema = {
  tags: ['E-Commerce Website Admin - Order Management'],
  summary: 'Update Order & Payment Status',
  security,
  body: {
    type: 'object',
    properties: {
      status: { type: 'string', example: 'CONFIRMED' },
      paymentStatus: { type: 'string', example: 'PAID' },
      fulfillmentStatus: { type: 'string', example: 'FULFILLED' },
      remarks: { type: 'string', example: 'Payment verified and order approved' },
    },
  },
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

export const createPaymentSwaggerSchema = {
  tags: ['E-Commerce Storefront - Razorpay Payment Gateway'],
  summary: 'Initiate Razorpay Gateway Order',
  description: 'Initiates Razorpay gateway order (supports RAZORPAY_BYPASS=true development mode).',
  body: {
    type: 'object',
    required: ['orderId'],
    properties: {
      orderId: { type: 'string', format: 'uuid' },
      paymentMethod: { type: 'string', example: 'RAZORPAY' },
    },
  },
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

export const verifyPaymentSwaggerSchema = {
  tags: ['E-Commerce Storefront - Razorpay Payment Gateway'],
  summary: 'Verify Razorpay Payment Signature',
  description: 'Verifies HMAC SHA256 payment signature or validates mock payload in bypass mode.',
  body: {
    type: 'object',
    required: ['orderId', 'gatewayOrderId'],
    properties: {
      orderId: { type: 'string', format: 'uuid' },
      gatewayOrderId: { type: 'string', example: 'rzp_mock_ord_123456' },
      gatewayPaymentId: { type: 'string', example: 'rzp_mock_pay_123456' },
      gatewaySignature: { type: 'string', example: 'bypass_signature' },
    },
  },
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

export const getAdminPaymentsSwaggerSchema = {
  tags: ['Website Admin - Payments & Audit Ledger'],
  summary: 'List Website Payments & Financial Metrics',
  description: 'Returns filterable payment records, total revenue, and transaction status breakdown for a website.',
  security,
  querystring: {
    type: 'object',
    required: ['websiteId'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      status: { type: 'string', example: 'PAID' },
      search: { type: 'string', example: 'rzp_mock_ord' },
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 20 },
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
          properties: {
            payments: { type: 'array', items: { type: 'object', additionalProperties: true } },
            pagination: { type: 'object', additionalProperties: true },
            summary: { type: 'object', additionalProperties: true },
          },
        },
      },
    },
  },
};

export const getAdminPaymentByIdSwaggerSchema = {
  tags: ['Website Admin - Payments & Audit Ledger'],
  summary: 'Get Payment Record with Detailed Transaction Audit Ledger',
  description: 'Retrieves full payment record including all event logs (PAYMENT_INITIATED, PAYMENT_SUCCESS, Webhook JSON payloads).',
  security,
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  querystring: {
    type: 'object',
    required: ['websiteId'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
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
          properties: {
            payment: { type: 'object', additionalProperties: true },
          },
        },
      },
    },
  },
};

// ==========================================
// 10. CUSTOMER WALLET & ADMIN WALLET CONTROLS
// ==========================================

export const getCustomerWalletSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Wallet'],
  summary: 'Get Customer Wallet Balance & Status',
  description: 'Returns customer digital wallet balance, currency, and blockage status.',
  security,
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

export const getCustomerWalletTransactionsSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Wallet'],
  summary: 'Get Customer Wallet Transaction History',
  description: 'Returns paginated wallet transaction ledger (TOPUP, ORDER_PAYMENT, REFUND_CREDIT, ADMIN_ADJUSTMENT).',
  security,
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 20 },
    },
  },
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

export const initiateWalletTopupSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Wallet'],
  summary: 'Initiate Wallet Top-Up Order',
  description: 'Initiates a payment gateway order to add funds to the customer wallet.',
  security,
  body: {
    type: 'object',
    required: ['amount'],
    properties: {
      amount: { type: 'number', example: 500 },
      paymentMethod: { type: 'string', example: 'RAZORPAY' },
    },
  },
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

export const verifyWalletTopupSwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Wallet'],
  summary: 'Verify Wallet Top-Up Payment Signature',
  description: 'Verifies top-up payment signature and credits customer wallet balance.',
  security,
  body: {
    type: 'object',
    required: ['gatewayOrderId'],
    properties: {
      gatewayOrderId: { type: 'string', example: 'rzp_topup_123456' },
      gatewayPaymentId: { type: 'string', example: 'rzp_pay_998877' },
      gatewaySignature: { type: 'string', example: 'bypass_signature' },
    },
  },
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

export const getAdminWalletsSwaggerSchema = {
  tags: ['Website Admin - Customer Wallets'],
  summary: 'List All Customer Wallets',
  description: 'Retrieves filterable customer wallets, aggregate balances, and status metrics.',
  security,
  querystring: {
    type: 'object',
    required: ['websiteId'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      customerId: { type: 'string', format: 'uuid' },
      search: { type: 'string' },
      isBlocked: { type: 'string', enum: ['true', 'false'] },
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 20 },
    },
  },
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

export const adminAdjustWalletSwaggerSchema = {
  tags: ['Website Admin - Customer Wallets'],
  summary: 'Admin Manual Wallet Balance Adjustment',
  description: 'Credits or debits customer wallet balance with a mandatory audit reason.',
  security,
  body: {
    type: 'object',
    required: ['websiteId', 'customerId', 'amount', 'type', 'reason'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      customerId: { type: 'string', format: 'uuid' },
      amount: { type: 'number', example: 100 },
      type: { type: 'string', enum: ['CREDIT', 'DEBIT'] },
      reason: { type: 'string', example: 'Goodwill gesture refund credit' },
    },
  },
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

export const adminBlockWalletSwaggerSchema = {
  tags: ['Website Admin - Customer Wallets'],
  summary: 'Block or Unblock Customer Wallet',
  description: 'Updates wallet blockage status with an optional restriction reason.',
  security,
  body: {
    type: 'object',
    required: ['websiteId', 'customerId', 'isBlocked'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      customerId: { type: 'string', format: 'uuid' },
      isBlocked: { type: 'boolean', example: true },
      reason: { type: 'string', example: 'Suspicious chargeback investigation' },
    },
  },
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

// ==========================================
// 11. CUSTOMER SUPPORT INQUIRIES & EMAIL REPLIES
// ==========================================

export const publicInquirySwaggerSchema = {
  tags: ['E-Commerce Storefront - Customer Support'],
  summary: 'Submit Support Inquiry (Public)',
  description: 'Submits a customer support inquiry with name, email, phone, subject, and message without requiring customer login.',
  body: {
    type: 'object',
    required: ['name', 'email', 'phone', 'subject', 'message'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      name: { type: 'string', example: 'Rahul Sharma' },
      email: { type: 'string', format: 'email', example: 'rahul@example.com' },
      phone: { type: 'string', example: '9876543210' },
      subject: { type: 'string', example: 'Inquiry regarding 3.5x TTL Loupe' },
      message: { type: 'string', example: 'Hi, is this loupe compatible with custom prescription lenses?' },
      orderId: { type: 'string', format: 'uuid' },
    },
  },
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

export const adminGetInquiriesSwaggerSchema = {
  tags: ['Website Admin - Support Inquiries'],
  summary: 'List All Customer Support Inquiries',
  description: 'Returns filterable support inquiries with customer details and conversation threads.',
  security,
  querystring: {
    type: 'object',
    required: ['websiteId'],
    properties: {
      websiteId: { type: 'string', format: 'uuid' },
      status: { type: 'string', enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] },
      search: { type: 'string' },
      page: { type: 'integer', default: 1 },
      limit: { type: 'integer', default: 20 },
    },
  },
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

export const adminReplyEmailSwaggerSchema = {
  tags: ['Website Admin - Support Inquiries'],
  summary: 'Reply to Customer Inquiry via Email',
  description: 'Records admin response and dispatches email directly to customer via existing EmailService mailer.',
  security,
  body: {
    type: 'object',
    required: ['ticketId', 'replyMessage'],
    properties: {
      ticketId: { type: 'string', format: 'uuid' },
      replyMessage: { type: 'string', example: 'Hello Rahul, yes we can fit custom prescription lenses for you.' },
      updateStatus: { type: 'string', enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'], default: 'RESOLVED' },
    },
  },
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




