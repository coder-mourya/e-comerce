import type { FastifyInstance } from 'fastify';
import { AppError } from '../../../common/errors/app-error.js';
import { EmailService } from '../../../email/services/email.service.js';
import {
  PublicInquiryInput,
  AdminReplyEmailInput,
  AdminTicketQueryInput,
} from './support.schemas.js';

function generateTicketNumber(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `TICK-${dateStr}-${randomSuffix}`;
}

export async function submitPublicInquiry(app: FastifyInstance, input: PublicInquiryInput) {
  let websiteId = input.websiteId;

  if (websiteId) {
    const existingWeb = await app.prisma.website.findUnique({ where: { id: websiteId } });
    if (!existingWeb) {
      websiteId = undefined;
    }
  }

  if (!websiteId) {
    const defaultWeb = await app.prisma.website.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!defaultWeb) {
      throw new AppError('NOT_FOUND', 'No website instance found.', 404);
    }
    websiteId = defaultWeb.id;
  }

  // Find or create customer by email
  let customer = await app.prisma.websiteCustomer.findUnique({
    where: {
      websiteId_email: { websiteId, email: input.email.toLowerCase().trim() },
    },
  });

  if (!customer) {
    const nameParts = input.name.trim().split(' ');
    const firstName = nameParts[0] || 'Guest';
    const lastName = nameParts.slice(1).join(' ') || null;

    customer = await app.prisma.websiteCustomer.create({
      data: {
        websiteId,
        firstName,
        lastName,
        email: input.email.toLowerCase().trim(),
        phone: input.phone,
        status: 'ACTIVE',
      },
    });
  }

  let validOrderId: string | null = null;
  if (input.orderId) {
    const existingOrder = await app.prisma.websiteOrder.findUnique({
      where: { id: input.orderId },
    });
    if (existingOrder) {
      validOrderId = existingOrder.id;
    }
  }

  const ticketNumber = generateTicketNumber();

  const ticket = await app.prisma.websiteSupportTicket.create({
    data: {
      websiteId,
      ticketNumber,
      customerId: customer.id,
      orderId: validOrderId,
      subject: input.subject.trim(),
      category: 'GENERAL_INQUIRY',
      priority: 'MEDIUM',
      status: 'OPEN',
      messages: {
        create: {
          senderType: 'CUSTOMER',
          senderId: customer.id,
          message: input.message.trim(),
        },
      },
    },
    include: {
      customer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
        },
      },
      messages: true,
    },
  });

  return ticket;
}

export async function adminGetInquiries(app: FastifyInstance, input: AdminTicketQueryInput) {
  const page = input.page || 1;
  const limit = input.limit || 20;
  const skip = (page - 1) * limit;

  const where: any = {
    websiteId: input.websiteId,
    ...(input.status && { status: input.status }),
    ...(input.search && {
      OR: [
        { ticketNumber: { contains: input.search, mode: 'insensitive' } },
        { subject: { contains: input.search, mode: 'insensitive' } },
        { customer: { firstName: { contains: input.search, mode: 'insensitive' } } },
        { customer: { email: { contains: input.search, mode: 'insensitive' } } },
        { customer: { phone: { contains: input.search, mode: 'insensitive' } } },
      ],
    }),
  };

  const [tickets, total, openCount, inProgressCount, resolvedCount] = await Promise.all([
    app.prisma.websiteSupportTicket.findMany({
      where,
      skip,
      take: limit,
      orderBy: { updatedAt: 'desc' },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        order: {
          select: {
            id: true,
            orderNumber: true,
            totalAmount: true,
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    }),
    app.prisma.websiteSupportTicket.count({ where }),
    app.prisma.websiteSupportTicket.count({ where: { websiteId: input.websiteId, status: 'OPEN' } }),
    app.prisma.websiteSupportTicket.count({ where: { websiteId: input.websiteId, status: 'IN_PROGRESS' } }),
    app.prisma.websiteSupportTicket.count({ where: { websiteId: input.websiteId, status: 'RESOLVED' } }),
  ]);

  return {
    tickets,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
    summary: {
      totalTickets: total,
      openTickets: openCount,
      inProgressTickets: inProgressCount,
      resolvedTickets: resolvedCount,
    },
  };
}

export async function adminSendEmailReply(
  app: FastifyInstance,
  adminUserId: string,
  input: AdminReplyEmailInput
) {
  const ticket = await app.prisma.websiteSupportTicket.findUnique({
    where: { id: input.ticketId },
    include: {
      customer: true,
    },
  });

  if (!ticket) {
    throw new AppError('NOT_FOUND', 'Support ticket not found', 404);
  }

  const newStatus = input.updateStatus || 'RESOLVED';

  // 1. Create message record
  const [createdMessage, updatedTicket] = await app.prisma.$transaction([
    app.prisma.websiteSupportMessage.create({
      data: {
        ticketId: ticket.id,
        senderType: 'ADMIN',
        senderId: adminUserId,
        message: input.replyMessage.trim(),
      },
    }),
    app.prisma.websiteSupportTicket.update({
      where: { id: ticket.id },
      data: {
        status: newStatus,
      },
      include: {
        customer: true,
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    }),
  ]);

  // 2. Dispatch email to customer using existing EmailService
  const customerName = `${ticket.customer.firstName} ${ticket.customer.lastName || ''}`.trim();
  const emailSent = await EmailService.sendSupportReplyEmail(
    ticket.customer.email,
    customerName,
    ticket.ticketNumber,
    ticket.subject,
    input.replyMessage.trim()
  );

  return {
    ticket: updatedTicket,
    message: createdMessage,
    emailSent,
  };
}
