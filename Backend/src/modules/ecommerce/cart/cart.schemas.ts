import { z } from 'zod';

export const cartItemInputSchema = z.object({
  productId: z.string().uuid('Valid product ID is required'),
  variantId: z.string().uuid().optional().nullable(),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').default(1),
});

export const cartMergeSchema = z.object({
  items: z.array(cartItemInputSchema),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
});

export type CartItemInput = z.infer<typeof cartItemInputSchema>;
export type CartMergeInput = z.infer<typeof cartMergeSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
