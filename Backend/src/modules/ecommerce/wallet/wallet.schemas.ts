import { z } from 'zod';

export const topupWalletSchema = z.object({
  amount: z.number().positive('Top-up amount must be greater than 0'),
  paymentMethod: z.string().optional().default('RAZORPAY'),
});

export const verifyWalletTopupSchema = z.object({
  gatewayOrderId: z.string().min(1, 'Gateway order ID is required'),
  gatewayPaymentId: z.string().optional(),
  gatewaySignature: z.string().optional(),
});

export const adminAdjustWalletSchema = z.object({
  websiteId: z.string().uuid('Valid websiteId is required'),
  customerId: z.string().uuid('Valid customerId is required'),
  amount: z.number().positive('Adjustment amount must be positive'),
  type: z.enum(['CREDIT', 'DEBIT']),
  reason: z.string().min(3, 'Detailed adjustment reason is required'),
});

export const adminBlockWalletSchema = z.object({
  websiteId: z.string().uuid('Valid websiteId is required'),
  customerId: z.string().uuid('Valid customerId is required'),
  isBlocked: z.boolean(),
  reason: z.string().optional(),
});

export const walletQuerySchema = z.object({
  websiteId: z.string().uuid('Valid websiteId is required'),
  customerId: z.string().uuid().optional(),
  search: z.string().optional(),
  isBlocked: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export type TopupWalletInput = z.infer<typeof topupWalletSchema>;
export type VerifyWalletTopupInput = z.infer<typeof verifyWalletTopupSchema>;
export type AdminAdjustWalletInput = z.infer<typeof adminAdjustWalletSchema>;
export type AdminBlockWalletInput = z.infer<typeof adminBlockWalletSchema>;
export type WalletQueryInput = z.infer<typeof walletQuerySchema>;
