import { z } from 'zod';

export const createWebsiteSchema = z.object({
  name: z.string().min(1, 'Website name is required'),
  code: z.string().min(1, 'Website code is required').regex(/^[a-z0-9-]+$/, 'Code must be lowercase alphanumeric with hyphens'),
  domain: z.string().optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional().default('ACTIVE'),
  logoUrl: z.string().optional().nullable(),
  supportEmail: z.string().email().optional().nullable(),
  supportPhone: z.string().optional().nullable(),
  currency: z.string().optional().default('INR'),
});

export const updateWebsiteSchema = z.object({
  name: z.string().min(1).optional(),
  code: z.string().min(1).regex(/^[a-z0-9-]+$/).optional(),
  domain: z.string().optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
  logoUrl: z.string().optional().nullable(),
  supportEmail: z.string().email().optional().nullable(),
  supportPhone: z.string().optional().nullable(),
  currency: z.string().optional(),
});

export const updateWebsiteSettingSchema = z.object({
  key: z.string().min(1, 'Setting key is required'),
  value: z.any(),
});

export type CreateWebsiteInput = z.infer<typeof createWebsiteSchema>;
export type UpdateWebsiteInput = z.infer<typeof updateWebsiteSchema>;
export type UpdateWebsiteSettingInput = z.infer<typeof updateWebsiteSettingSchema>;
