import { z } from 'zod';

export const checkoutItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional().nullable(),
  quantity: z.number().int().positive().default(1),
});

export const cartCheckoutItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional().nullable(),
  quantity: z.number().int().positive().default(1),
});

export const calculateCheckoutSchema = z.object({
  websiteId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional(),
  items: z.array(cartCheckoutItemSchema).min(1, 'Cart items required for checkout calculation'),
  couponCode: z.string().optional(),
  useWallet: z.boolean().optional().default(false),
});

export const checkoutCalculateSchema = calculateCheckoutSchema;

export const createOrderSchema = z.object({
  websiteId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional(),
  guestToken: z.string().optional(),
  cartId: z.string().uuid().optional(),
  customerEmail: z.string().email('Valid customer email is required'),
  customerPhone: z.string().min(10, 'Valid customer phone is required'),
  items: z.array(cartCheckoutItemSchema).optional(),
  shippingAddress: z.object({
    fullName: z.string().min(2, 'Full name is required'),
    phone: z.string().min(10, 'Phone is required'),
    addressLine1: z.string().min(3, 'Address line 1 is required'),
    addressLine2: z.string().optional(),
    city: z.string().min(2, 'City is required'),
    state: z.string().min(2, 'State is required'),
    postalCode: z.string().min(4, 'Postal code is required'),
    country: z.string().default('India'),
  }),
  billingAddress: z
    .object({
      fullName: z.string().min(2, 'Full name is required'),
      phone: z.string().min(10, 'Phone is required'),
      addressLine1: z.string().min(3, 'Address line 1 is required'),
      addressLine2: z.string().optional(),
      city: z.string().min(2, 'City is required'),
      state: z.string().min(2, 'State is required'),
      postalCode: z.string().min(4, 'Postal code is required'),
      country: z.string().default('India'),
    })
    .optional(),
  paymentMethod: z.enum(['COD', 'RAZORPAY', 'WALLET', 'STRIPE']).default('RAZORPAY'),
  useWallet: z.boolean().optional().default(false),
  notes: z.string().optional(),
});

export const adminOrderQuerySchema = z.object({
  websiteId: z.string().uuid().optional(),
  status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED']).optional(),
  fulfillmentStatus: z.enum(['UNFULFILLED', 'PARTIALLY_FULFILLED', 'FULFILLED', 'RETURNED']).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().default(20),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED']).optional(),
  fulfillmentStatus: z.enum(['UNFULFILLED', 'PARTIALLY_FULFILLED', 'FULFILLED', 'RETURNED']).optional(),
  remarks: z.string().optional(),
});

export type CheckoutCalculateInput = z.infer<typeof calculateCheckoutSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type AdminOrderQueryInput = z.infer<typeof adminOrderQuerySchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
