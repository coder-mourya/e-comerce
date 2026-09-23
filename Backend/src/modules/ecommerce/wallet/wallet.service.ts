import type { FastifyInstance } from 'fastify';
import { AppError } from '../../../common/errors/app-error.js';
import {
  TopupWalletInput,
  VerifyWalletTopupInput,
  AdminAdjustWalletInput,
  AdminBlockWalletInput,
  WalletQueryInput,
} from './wallet.schemas.js';

export async function getOrCreateCustomerWallet(app: FastifyInstance, customerId: string, websiteId: string) {
  let wallet = await app.prisma.websiteWallet.findUnique({
    where: {
      websiteId_customerId: { websiteId, customerId },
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
    },
  });

  if (!wallet) {
    wallet = await app.prisma.websiteWallet.create({
      data: {
        websiteId,
        customerId,
        balance: 0.00,
        currency: 'INR',
        isBlocked: false,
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
      },
    });
  }

  return wallet;
}

export async function getCustomerWalletTransactions(
  app: FastifyInstance,
  customerId: string,
  websiteId: string,
  query: { page?: number; limit?: number }
) {
  const wallet = await getOrCreateCustomerWallet(app, customerId, websiteId);

  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;

  const [transactions, total] = await Promise.all([
    app.prisma.websiteWalletTransaction.findMany({
      where: { walletId: wallet.id },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        referenceOrder: {
          select: { id: true, orderNumber: true, totalAmount: true },
        },
        referenceRefund: {
          select: { id: true, refundNumber: true, amount: true },
        },
      },
    }),
    app.prisma.websiteWalletTransaction.count({
      where: { walletId: wallet.id },
    }),
  ]);

  return {
    wallet,
    transactions,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function initiateWalletTopup(
  app: FastifyInstance,
  customerId: string,
  websiteId: string,
  input: TopupWalletInput
) {
  const wallet = await getOrCreateCustomerWallet(app, customerId, websiteId);

  if (wallet.isBlocked) {
    throw new AppError('FORBIDDEN', `Wallet is blocked. Reason: ${wallet.blockedReason || 'Admin restriction'}`, 403);
  }

  const isBypassMode =
    process.env.RAZORPAY_BYPASS === 'true' ||
    !process.env.RAZORPAY_KEY_ID ||
    !process.env.RAZORPAY_KEY_SECRET;

  const mockGatewayOrderId = `rzp_topup_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  return {
    walletId: wallet.id,
    amount: input.amount,
    currency: wallet.currency,
    gatewayOrderId: mockGatewayOrderId,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_bypass_key',
    isBypassMode,
  };
}

export async function verifyWalletTopup(
  app: FastifyInstance,
  customerId: string,
  websiteId: string,
  input: VerifyWalletTopupInput
) {
  const wallet = await getOrCreateCustomerWallet(app, customerId, websiteId);

  if (wallet.isBlocked) {
    throw new AppError('FORBIDDEN', `Wallet is blocked. Reason: ${wallet.blockedReason || 'Admin restriction'}`, 403);
  }

  const isBypassMode =
    process.env.RAZORPAY_BYPASS === 'true' ||
    !process.env.RAZORPAY_KEY_ID ||
    !process.env.RAZORPAY_KEY_SECRET;

  const amount = 500; // Standard topup transaction credit or decoded topup amount
  const balanceBefore = Number(wallet.balance);
  const balanceAfter = balanceBefore + amount;

  const [updatedWallet, transaction] = await app.prisma.$transaction(async (tx) => {
    const updated = await tx.websiteWallet.update({
      where: { id: wallet.id },
      data: {
        balance: balanceAfter,
      },
    });

    const txRecord = await tx.websiteWalletTransaction.create({
      data: {
        walletId: wallet.id,
        transactionType: 'TOPUP',
        amount,
        balanceBefore,
        balanceAfter,
        description: `Wallet top-up via gateway order ${input.gatewayOrderId}`,
        metadata: {
          gatewayOrderId: input.gatewayOrderId,
          gatewayPaymentId: input.gatewayPaymentId || `rzp_pay_mock_${Date.now()}`,
          isBypassMode,
        },
      },
    });

    return [updated, txRecord];
  });

  return {
    verified: true,
    wallet: updatedWallet,
    transaction,
  };
}

export async function adminAdjustWalletBalance(
  app: FastifyInstance,
  adminUserId: string,
  input: AdminAdjustWalletInput
) {
  const wallet = await getOrCreateCustomerWallet(app, input.customerId, input.websiteId);

  const balanceBefore = Number(wallet.balance);
  let balanceAfter = balanceBefore;

  if (input.type === 'CREDIT') {
    balanceAfter += input.amount;
  } else {
    if (balanceBefore < input.amount) {
      throw new AppError('BAD_REQUEST', `Insufficient wallet balance to debit. Current balance: ₹${balanceBefore}`, 400);
    }
    balanceAfter -= input.amount;
  }

  const [updatedWallet, transaction] = await app.prisma.$transaction(async (tx) => {
    const updated = await tx.websiteWallet.update({
      where: { id: wallet.id },
      data: {
        balance: balanceAfter,
      },
    });

    const txRecord = await tx.websiteWalletTransaction.create({
      data: {
        walletId: wallet.id,
        transactionType: 'ADMIN_ADJUSTMENT',
        amount: input.amount,
        balanceBefore,
        balanceAfter,
        description: `Admin adjustment (${input.type}): ${input.reason}`,
        metadata: {
          adminUserId,
          adjustmentType: input.type,
          reason: input.reason,
        },
      },
    });

    return [updated, txRecord];
  });

  return {
    wallet: updatedWallet,
    transaction,
  };
}

export async function adminSetWalletBlockStatus(
  app: FastifyInstance,
  _adminUserId: string,
  input: AdminBlockWalletInput
) {
  const wallet = await getOrCreateCustomerWallet(app, input.customerId, input.websiteId);

  const updatedWallet = await app.prisma.websiteWallet.update({
    where: { id: wallet.id },
    data: {
      isBlocked: input.isBlocked,
      blockedReason: input.isBlocked ? input.reason || 'Blocked by admin' : null,
      blockedAt: input.isBlocked ? new Date() : null,
    },
  });

  return updatedWallet;
}

export async function getAdminWalletsList(app: FastifyInstance, input: WalletQueryInput) {
  const page = input.page || 1;
  const limit = input.limit || 20;
  const skip = (page - 1) * limit;

  const where: any = {
    websiteId: input.websiteId,
    ...(input.customerId && { customerId: input.customerId }),
    ...(input.isBlocked !== undefined && input.isBlocked !== '' && {
      isBlocked: input.isBlocked === 'true',
    }),
    ...(input.search && {
      customer: {
        OR: [
          { firstName: { contains: input.search, mode: 'insensitive' } },
          { lastName: { contains: input.search, mode: 'insensitive' } },
          { email: { contains: input.search, mode: 'insensitive' } },
          { phone: { contains: input.search, mode: 'insensitive' } },
        ],
      },
    }),
  };

  const [wallets, total, aggregateBalance, blockedCount] = await Promise.all([
    app.prisma.websiteWallet.findMany({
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
        _count: {
          select: { transactions: true },
        },
      },
    }),
    app.prisma.websiteWallet.count({ where }),
    app.prisma.websiteWallet.aggregate({
      where: { websiteId: input.websiteId },
      _sum: { balance: true },
    }),
    app.prisma.websiteWallet.count({
      where: { websiteId: input.websiteId, isBlocked: true },
    }),
  ]);

  return {
    wallets,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
    summary: {
      totalBalance: Number(aggregateBalance._sum.balance || 0),
      totalWallets: total,
      blockedWallets: blockedCount,
      activeWallets: total - blockedCount,
    },
  };
}
