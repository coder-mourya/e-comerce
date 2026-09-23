import { z } from 'zod';

export const publicInquirySchema = z.object({
  websiteId: z.string().uuid().optional(),
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email address is required'),
  phone: z.string().min(10, 'Valid 10-digit phone number is required'),
  subject: z.string().min(3, 'Subject is required'),
  message: z.string().min(5, 'Message is required'),
  orderId: z.string().uuid().optional().nullable(),
});

export const adminReplyEmailSchema = z.object({
  ticketId: z.string().uuid('Valid ticketId is required'),
  replyMessage: z.string().min(2, 'Reply message is required'),
  updateStatus: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional().default('RESOLVED'),
});

export const adminTicketQuerySchema = z.object({
  websiteId: z.string().uuid('Valid websiteId is required'),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
  search: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export type PublicInquiryInput = z.infer<typeof publicInquirySchema>;
export type AdminReplyEmailInput = z.infer<typeof adminReplyEmailSchema>;
export type AdminTicketQueryInput = z.infer<typeof adminTicketQuerySchema>;
