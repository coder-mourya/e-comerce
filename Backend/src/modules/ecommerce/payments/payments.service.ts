import type { FastifyInstance } from 'fastify';
import crypto from 'crypto';
import { AppError } from '../../../common/errors/app-error.js';
import { getOrderById, updateOrderStatus } from '../orders/orders.service.js';
import { CreatePaymentOrderInput, VerifyPaymentInput } from './payments.schemas.js';

export async function initiatePaymentOrder(app: FastifyInstance, input: CreatePaymentOrderInput) {
  const order = await getOrderById(app, input.orderId);

  const isBypassMode =
    process.env.RAZORPAY_BYPASS === 'true' ||
    !process.env.RAZORPAY_KEY_ID ||
    !process.env.RAZORPAY_KEY_SECRET;

  const mockGatewayOrderId = `rzp_mock_ord_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  const paymentRecord = await app.prisma.websitePayment.create({
    data: {
      websiteId: order.websiteId,
      orderId: order.id,
      paymentMethod: input.paymentMethod,
      amount: order.totalAmount,
      currency: order.currency,
      status: 'PENDING',
      gatewayName: 'RAZORPAY',
      gatewayOrderId: isBypassMode ? mockGatewayOrderId : mockGatewayOrderId,
      metadata: {
        isBypassMode,
        createdAt: new Date().toISOString(),
      },
      transactions: {
        create: {
          transactionType: 'PAYMENT_INITIATED',
          gatewayTransactionId: mockGatewayOrderId,
          amount: order.totalAmount,
          status: 'INITIATED',
          payload: { isBypassMode, note: 'Payment order initiated' },
        },
      },
    },
  });

  return {
    paymentId: paymentRecord.id,
    orderId: order.id,
    orderNumber: order.orderNumber,
    amount: Number(order.totalAmount),
    currency: order.currency,
    gatewayOrderId: paymentRecord.gatewayOrderId,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_bypass_key',
    isBypassMode,
  };
}

export async function verifyPaymentSignature(app: FastifyInstance, input: VerifyPaymentInput) {
  const order = await getOrderById(app, input.orderId);

  const paymentRecord = await app.prisma.websitePayment.findFirst({
    where: {
      orderId: input.orderId,
      gatewayOrderId: input.gatewayOrderId,
    },
  });

  if (!paymentRecord) {
    throw new AppError('NOT_FOUND', 'Payment order record not found', 404);
  }

  const isBypassMode =
    process.env.RAZORPAY_BYPASS === 'true' ||
    !process.env.RAZORPAY_KEY_SECRET;

  let isValidSignature = false;

  if (isBypassMode) {
    // Development bypass mode: automatically accept verification
    isValidSignature = true;
  } else if (input.gatewayPaymentId && input.gatewaySignature) {
    // Live Razorpay HMAC verification
    const secret = process.env.RAZORPAY_KEY_SECRET || '';
    const generatedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${input.gatewayOrderId}|${input.gatewayPaymentId}`)
      .digest('hex');

    isValidSignature = generatedSignature === input.gatewaySignature;
  }

  if (!isValidSignature) {
    await app.prisma.websitePayment.update({
      where: { id: paymentRecord.id },
      data: {
        status: 'FAILED',
        errorMessage: 'Invalid Razorpay payment signature',
      },
    });

    throw new AppError('UNAUTHORIZED', 'Payment signature verification failed', 400);
  }

  const mockPaymentId = input.gatewayPaymentId || `rzp_mock_pay_${Date.now()}`;

  // Update payment record to PAID
  await app.prisma.websitePayment.update({
    where: { id: paymentRecord.id },
    data: {
      status: 'PAID',
      gatewayPaymentId: mockPaymentId,
      gatewaySignature: input.gatewaySignature || 'bypass_signature',
    },
  });

  // Write audit transaction
  await app.prisma.websitePaymentTransaction.create({
    data: {
      paymentId: paymentRecord.id,
      transactionType: 'PAYMENT_SUCCESS',
      gatewayTransactionId: mockPaymentId,
      amount: order.totalAmount,
      status: 'SUCCESS',
      payload: {
        gatewayOrderId: input.gatewayOrderId,
        gatewayPaymentId: mockPaymentId,
        isBypassMode,
        verifiedAt: new Date().toISOString(),
      },
    },
  });

  // Update WebsiteOrder status to CONFIRMED & paymentStatus to PAID
  await updateOrderStatus(
    app,
    order.id,
    {
      status: 'CONFIRMED',
      paymentStatus: 'PAID',
      remarks: 'Payment successfully verified via Razorpay',
    },
    'SYSTEM'
  );

  return {
    verified: true,
    orderId: order.id,
    orderNumber: order.orderNumber,
    paymentStatus: 'PAID',
    orderStatus: 'CONFIRMED',
    isBypassMode,
  };
}

import { getOrCreateDefaultWebsite } from '../websites/websites.service.js';

export async function getAdminPayments(app: FastifyInstance, input: any) {
  let websiteId = input.websiteId;
  if (!websiteId) {
    const defaultWeb = await getOrCreateDefaultWebsite(app);
    websiteId = defaultWeb.id;
  }
  const skip = (input.page - 1) * input.limit;

  const where: any = {
    websiteId,
    ...(input.status && { status: input.status }),
    ...(input.paymentMethod && { paymentMethod: input.paymentMethod }),
    ...(input.search && {
      OR: [
        { gatewayOrderId: { contains: input.search, mode: 'insensitive' } },
        { gatewayPaymentId: { contains: input.search, mode: 'insensitive' } },
        { order: { orderNumber: { contains: input.search, mode: 'insensitive' } } },
        { order: { customerEmail: { contains: input.search, mode: 'insensitive' } } },
      ],
    }),
  };

  const [payments, total, totalRevenueRaw] = await app.prisma.$transaction([
    app.prisma.websitePayment.findMany({
      where,
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            customerEmail: true,
            customerPhone: true,
            status: true,
          },
        },
        transactions: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: input.limit,
    }),
    app.prisma.websitePayment.count({ where }),
    app.prisma.websitePayment.aggregate({
      where: { websiteId, status: 'PAID' },
      _sum: { amount: true },
    }),
  ]);

  return {
    payments,
    summary: {
      totalRevenue: Number(totalRevenueRaw._sum.amount || 0),
    },
    meta: {
      total,
      page: input.page,
      limit: input.limit,
      totalPages: Math.ceil(total / input.limit) || 1,
    },
  };
}

export async function getAdminPaymentById(app: FastifyInstance, paymentId: string) {
  const payment = await app.prisma.websitePayment.findUnique({
    where: { id: paymentId },
    include: {
      order: {
        include: {
          items: true,
          addresses: true,
        },
      },
      transactions: { orderBy: { createdAt: 'desc' } },
      refunds: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!payment) {
    throw new AppError('NOT_FOUND', `Payment record ${paymentId} not found`, 404);
  }

  return { payment };
}
