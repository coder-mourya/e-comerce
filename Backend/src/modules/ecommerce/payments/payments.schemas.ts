import { z } from 'zod';

export const createPaymentOrderSchema = z.object({
  websiteId: z.string().uuid().optional(),
  orderId: z.string().uuid(),
  paymentMethod: z.enum(['COD', 'RAZORPAY', 'WALLET', 'STRIPE']).default('RAZORPAY'),
});

export const verifyPaymentSchema = z.object({
  paymentId: z.string().uuid().optional(),
  orderId: z.string().uuid(),
  gatewayOrderId: z.string(),
  gatewayPaymentId: z.string().optional(),
  gatewaySignature: z.string().optional(),
});

export const adminPaymentQuerySchema = z.object({
  websiteId: z.string().uuid().optional(),
  status: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED']).optional(),
  paymentMethod: z.enum(['COD', 'RAZORPAY', 'WALLET', 'STRIPE']).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().default(20),
});

export type CreatePaymentOrderInput = z.infer<typeof createPaymentOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
export type AdminPaymentQueryInput = z.infer<typeof adminPaymentQuerySchema>;
