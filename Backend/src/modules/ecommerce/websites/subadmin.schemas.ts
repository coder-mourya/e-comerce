import { z } from 'zod';

export const createSubadminSchema = z.object({
  websiteId: z.string().uuid('Valid website ID is required'),
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional().nullable(),
});

export const updateSubadminStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']),
});

export const subadminLoginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
  websiteId: z.string().uuid().optional(),
});

export type CreateSubadminInput = z.infer<typeof createSubadminSchema>;
export type UpdateSubadminStatusInput = z.infer<typeof updateSubadminStatusSchema>;
export type SubadminLoginInput = z.infer<typeof subadminLoginSchema>;
