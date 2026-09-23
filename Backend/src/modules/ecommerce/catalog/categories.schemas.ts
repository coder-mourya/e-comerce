import { z } from 'zod';

export const createCategorySchema = z.object({
  websiteId: z.string().uuid('Valid website ID is required'),
  parentId: z.string().uuid().optional().nullable(),
  name: z.string().min(1, 'Category name is required'),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  sortOrder: z.number().int().optional().default(0),
  isVisible: z.boolean().optional().default(true),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
});

export const updateCategorySchema = createCategorySchema.partial().omit({ websiteId: true });

export const categoryQuerySchema = z.object({
  websiteId: z.string().uuid().optional(),
  parentId: z.string().uuid().optional().nullable(),
  isVisible: z.string().transform((val) => val === 'true').optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CategoryQueryInput = z.infer<typeof categoryQuerySchema>;
