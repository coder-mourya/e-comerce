import { z } from 'zod';

export const productOptionValueSchema = z.object({
  value: z.string().min(1, 'Value is required'),
  position: z.number().int().optional().default(0),
});

export const productOptionSchema = z.object({
  name: z.string().min(1, 'Option name is required'),
  position: z.number().int().optional().default(0),
  values: z.array(productOptionValueSchema).min(1, 'At least one value is required'),
});

export const productVariantSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().optional(),
  sku: z.string().optional().nullable(),
  barcode: z.string().optional().nullable(),
  price: z.coerce.number().min(0, 'Price must be positive'),
  compareAtPrice: z.coerce.number().optional().nullable(),
  costPrice: z.coerce.number().optional().nullable(),
  weight: z.coerce.number().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  isAvailable: z.boolean().optional().default(true),
  optionValues: z.record(z.string(), z.string()).optional(), // e.g. { "Taper": "10°", "Color": "Blue" }
});

export const productImageSchema = z.object({
  id: z.string().uuid().optional(),
  url: z.string().url('Valid image URL is required'),
  imageKey: z.string().optional().nullable(),
  altText: z.string().optional().nullable(),
  sortOrder: z.coerce.number().int().optional().default(0),
  isPrimary: z.boolean().optional().default(false),
});

export const createProductSchema = z.object({
  websiteId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  title: z.string().min(1, 'Product title is required'),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  specifications: z.record(z.string(), z.any()).optional().nullable(),
  brand: z.string().optional().nullable(),
  tags: z.array(z.string()).optional().nullable(),
  basePrice: z.coerce.number().min(0).default(0),
  compareAtPrice: z.coerce.number().optional().nullable(),
  sku: z.string().optional().nullable(),
  barcode: z.string().optional().nullable(),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).default('DRAFT'),
  isVisible: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  canonicalUrl: z.string().optional().nullable(),
  options: z.array(productOptionSchema).optional().default([]),
  variants: z.array(productVariantSchema).optional().default([]),
  images: z.array(productImageSchema).optional().default([]),
});

export const updateProductSchema = createProductSchema.partial().omit({ websiteId: true });

export const productQuerySchema = z.object({
  websiteId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).optional(),
  search: z.string().optional(),
  isFeatured: z.preprocess((val) => val === 'true', z.boolean()).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).optional().default(20),
});

export const publicProductQuerySchema = z.object({
  websiteId: z.string().uuid().optional(),
  websiteCode: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  categorySlug: z.string().optional(),
  brand: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  search: z.string().optional(),
  isFeatured: z.preprocess((val) => val === 'true', z.boolean()).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).optional().default(20),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;
export type PublicProductQueryInput = z.infer<typeof publicProductQuerySchema>;
