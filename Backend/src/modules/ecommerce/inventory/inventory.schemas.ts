import { z } from 'zod';

export const adjustStockSchema = z.object({
  websiteId: z.string().uuid('Valid website ID is required'),
  productId: z.string().uuid('Valid product ID is required'),
  variantId: z.string().uuid().optional().nullable(),
  changeType: z.enum([
    'STOCK_IN',
    'STOCK_OUT',
    'ADJUSTMENT',
    'ORDER_RESERVATION',
    'ORDER_FULFILLMENT',
    'ORDER_CANCELLATION',
    'RETURN_RESTOCK',
  ]),
  quantityDelta: z.coerce.number().int('Quantity delta must be an integer'),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
  trackQuantity: z.boolean().optional(),
  allowBackorder: z.boolean().optional(),
  backorderLimit: z.coerce.number().int().min(0).optional().nullable(),
  note: z.string().min(1, 'Reason / audit note is required for stock movement'),
});

export const inventoryQuerySchema = z.object({
  websiteId: z.string().uuid().optional(),
  productId: z.string().uuid().optional(),
  search: z.string().optional(),
  lowStockOnly: z.preprocess((val) => val === 'true', z.boolean()).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).optional().default(20),
});

export const inventoryLogQuerySchema = z.object({
  websiteId: z.string().uuid().optional(),
  inventoryId: z.string().uuid().optional(),
  productId: z.string().uuid().optional(),
  changeType: z.enum([
    'STOCK_IN',
    'STOCK_OUT',
    'ADJUSTMENT',
    'ORDER_RESERVATION',
    'ORDER_FULFILLMENT',
    'ORDER_CANCELLATION',
    'RETURN_RESTOCK',
  ]).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).optional().default(20),
});

export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
export type InventoryQueryInput = z.infer<typeof inventoryQuerySchema>;
export type InventoryLogQueryInput = z.infer<typeof inventoryLogQuerySchema>;
