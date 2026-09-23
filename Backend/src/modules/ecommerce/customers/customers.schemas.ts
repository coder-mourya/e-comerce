import { z } from 'zod';

export const sendOtpSchema = z.object({
  mobileNumber: z.string().min(10, 'Valid 10-digit mobile number is required'),
});

export const verifyOtpSchema = z.object({
  mobileNumber: z.string().min(10, 'Valid 10-digit mobile number is required'),
  otp: z.string().length(6, 'OTP must be 6 digits'),
});

export const otpSignupSchema = z.object({
  signupToken: z.string().min(1, 'Verified signup token is required'),
  websiteId: z.string().uuid('Valid website ID is required'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
  email: z.string().email('Valid email address is required'),
});

export const updateCustomerProfileSchema = z.object({
  firstName: z.string().min(1, 'First name is required').optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
});

export const customerAddressSchema = z.object({
  fullName: z.string().min(1, 'Full name is required'),
  phone: z.string().min(1, 'Phone number is required'),
  addressLine1: z.string().min(1, 'Address line 1 is required'),
  addressLine2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  postalCode: z.string().min(1, 'Postal code is required'),
  country: z.string().default('India'),
  addressType: z.enum(['SHIPPING', 'BILLING', 'BOTH']).default('BOTH'),
  isDefault: z.boolean().default(false),
});

export const adminCustomerQuerySchema = z.object({
  websiteId: z.string().uuid().optional(),
  search: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'BLOCKED']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).optional().default(20),
});

export const adminUpdateCustomerStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'BLOCKED']),
});

export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type OtpSignupInput = z.infer<typeof otpSignupSchema>;
export type UpdateCustomerProfileInput = z.infer<typeof updateCustomerProfileSchema>;
export type CustomerAddressInput = z.infer<typeof customerAddressSchema>;
export type AdminCustomerQueryInput = z.infer<typeof adminCustomerQuerySchema>;
export type AdminUpdateCustomerStatusInput = z.infer<typeof adminUpdateCustomerStatusSchema>;
