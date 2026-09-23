import type { FastifyInstance } from 'fastify';
import type { Prisma } from '@prisma/client';
import { AppError } from '../../../common/errors/app-error.js';
import { getOrCreateDefaultWebsiteId } from '../customers/customers.service.js';
import {
  CheckoutCalculateInput,
  CreateOrderInput,
  AdminOrderQueryInput,
  UpdateOrderStatusInput,
} from './orders.schemas.js';

function generateOrderNumber(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${dateStr}-${randomSuffix}`;
}

export async function calculateCheckoutSummary(app: FastifyInstance, input: CheckoutCalculateInput) {
  let subtotal = 0;
  const itemSummaries = [];

  for (const item of input.items) {
    const product = await app.prisma.websiteProduct.findUnique({
      where: { id: item.productId },
      select: {
        id: true,
        title: true,
        slug: true,
        basePrice: true,
        compareAtPrice: true,
        sku: true,
        status: true,
        isVisible: true,
      },
    });

    if (!product || product.status !== 'ACTIVE' || !product.isVisible) {
      throw new AppError('NOT_FOUND', `Product ${item.productId} is not available for purchase`, 404);
    }

    let unitPrice = Number(product.basePrice);
    let variantTitle = null;
    let sku = product.sku;

    if (item.variantId) {
      const variant = await app.prisma.websiteProductVariant.findUnique({
        where: { id: item.variantId },
      });
      if (!variant) {
        throw new AppError('NOT_FOUND', `Product variant ${item.variantId} not found`, 404);
      }
      unitPrice = Number(variant.price);
      sku = variant.sku || sku;
      variantTitle = variant.sku || 'Selected Variant';
    }

    const itemTotal = unitPrice * item.quantity;
    subtotal += itemTotal;

    itemSummaries.push({
      productId: product.id,
      variantId: item.variantId || null,
      productName: product.title,
      variantTitle,
      sku,
      unitPrice,
      quantity: item.quantity,
      totalAmount: itemTotal,
    });
  }

  const shippingAmount = subtotal > 10000 ? 0 : 250;
  const taxAmount = Math.round(subtotal * 0.18); // 18% GST estimate
  const discountAmount = 0;
  const totalAmount = subtotal + shippingAmount + taxAmount - discountAmount;

  return {
    subtotalAmount: subtotal,
    taxAmount,
    shippingAmount,
    discountAmount,
    totalAmount,
    currency: 'INR',
    items: itemSummaries,
  };
}

export async function createOrderWithSnapshots(
  app: FastifyInstance,
  input: CreateOrderInput,
  customerId?: string
) {
  const websiteId = input.websiteId || (await getOrCreateDefaultWebsiteId(app));

  let orderItemsToCreate: Array<{
    productId: string;
    variantId?: string | null;
    quantity: number;
  }> = [];

  if (input.items && input.items.length > 0) {
    orderItemsToCreate = input.items;
  } else if (input.cartId) {
    const cart = await app.prisma.websiteCart.findUnique({
      where: { id: input.cartId },
      include: { items: true },
    });
    if (!cart || cart.items.length === 0) {
      throw new AppError('VALIDATION_ERROR', 'Cart is empty or invalid', 400);
    }
    orderItemsToCreate = cart.items.map((ci) => ({
      productId: ci.productId,
      variantId: ci.variantId,
      quantity: ci.quantity,
    }));
  } else {
    throw new AppError('VALIDATION_ERROR', 'Order must contain either items or a valid cartId', 400);
  }

  const calculation = await calculateCheckoutSummary(app, {
    websiteId,
    items: orderItemsToCreate,
    useWallet: input.useWallet || false,
  });

  const orderNumber = generateOrderNumber();

  // Create Order in database inside interactive transaction
  const createdOrder = await app.prisma.$transaction(async (tx) => {
    let walletAmountUsed = 0;
    if (input.useWallet && customerId) {
      const customerWallet = await tx.websiteWallet.findUnique({
        where: { websiteId_customerId: { websiteId, customerId } },
      });

      if (customerWallet && !customerWallet.isBlocked && Number(customerWallet.balance) > 0) {
        const availableBalance = Number(customerWallet.balance);
        walletAmountUsed = Math.min(availableBalance, calculation.totalAmount);
      }
    }

    const finalPayableTotal = Math.max(0, calculation.totalAmount - walletAmountUsed);
    const initialPaymentStatus = finalPayableTotal === 0 ? 'PAID' : 'PENDING';
    const initialOrderStatus = finalPayableTotal === 0 ? 'CONFIRMED' : 'PENDING';

    const order = await tx.websiteOrder.create({
      data: {
        websiteId,
        orderNumber,
        customerId: customerId || null,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        status: initialOrderStatus,
        paymentStatus: initialPaymentStatus,
        fulfillmentStatus: 'UNFULFILLED',
        subtotalAmount: calculation.subtotalAmount,
        taxAmount: calculation.taxAmount,
        shippingAmount: calculation.shippingAmount,
        discountAmount: calculation.discountAmount,
        walletAmountUsed,
        totalAmount: finalPayableTotal,
        currency: calculation.currency,
        notes: input.notes || null,
        addresses: {
          create: [
            {
              addressType: 'SHIPPING',
              fullName: input.shippingAddress.fullName,
              phone: input.shippingAddress.phone,
              addressLine1: input.shippingAddress.addressLine1,
              addressLine2: input.shippingAddress.addressLine2 || null,
              city: input.shippingAddress.city,
              state: input.shippingAddress.state,
              postalCode: input.shippingAddress.postalCode,
              country: input.shippingAddress.country || 'India',
            },
            {
              addressType: 'BILLING',
              fullName: input.billingAddress?.fullName || input.shippingAddress.fullName,
              phone: input.billingAddress?.phone || input.shippingAddress.phone,
              addressLine1: input.billingAddress?.addressLine1 || input.shippingAddress.addressLine1,
              addressLine2: input.billingAddress?.addressLine2 || input.shippingAddress.addressLine2 || null,
              city: input.billingAddress?.city || input.shippingAddress.city,
              state: input.billingAddress?.state || input.shippingAddress.state,
              postalCode: input.billingAddress?.postalCode || input.shippingAddress.postalCode,
              country: input.billingAddress?.country || input.shippingAddress.country || 'India',
            },
          ],
        },
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: 'PENDING',
            changedByRole: customerId ? 'CUSTOMER' : 'GUEST',
            changedById: customerId || null,
            remarks: 'Order placed by customer',
          },
        },
      },
    });

    for (const item of calculation.items) {
      await tx.websiteOrderItem.create({
        data: {
          orderId: order.id,
          productId: item.productId,
          variantId: item.variantId,
          productName: item.productName,
          variantTitle: item.variantTitle,
          sku: item.sku,
          price: item.unitPrice,
          quantity: item.quantity,
          totalAmount: item.totalAmount,
          snapshotData: {
            productName: item.productName,
            variantTitle: item.variantTitle,
            sku: item.sku,
            unitPrice: item.unitPrice,
            timestamp: new Date().toISOString(),
          },
        },
      });

      // Deduct / reserve inventory
      const inv = await tx.websiteInventory.findFirst({
        where: {
          websiteId,
          productId: item.productId,
          variantId: item.variantId || null,
        },
      });

      if (inv && inv.trackQuantity) {
        const newQty = Math.max(0, inv.quantity - item.quantity);
        await tx.websiteInventory.update({
          where: { id: inv.id },
          data: { quantity: newQty },
        });

        await tx.websiteInventoryLog.create({
          data: {
            websiteId,
            inventoryId: inv.id,
            referenceOrderId: order.id,
            changeType: 'STOCK_OUT',
            quantityDelta: -item.quantity,
            quantityAfter: newQty,
            note: `Order ${orderNumber} placed`,
          },
        });
      }
    }

    if (walletAmountUsed > 0 && customerId) {
      const customerWallet = await tx.websiteWallet.findUnique({
        where: { websiteId_customerId: { websiteId, customerId } },
      });

      if (customerWallet) {
        const balanceBefore = Number(customerWallet.balance);
        const balanceAfter = Math.max(0, balanceBefore - walletAmountUsed);

        await tx.websiteWallet.update({
          where: { id: customerWallet.id },
          data: { balance: balanceAfter },
        });

        await tx.websiteWalletTransaction.create({
          data: {
            walletId: customerWallet.id,
            transactionType: 'ORDER_PAYMENT',
            amount: walletAmountUsed,
            balanceBefore,
            balanceAfter,
            referenceOrderId: order.id,
            description: `Payment for order ${orderNumber}`,
          },
        });
      }
    }

    if (input.cartId) {
      await tx.websiteCartItem.deleteMany({
        where: { cartId: input.cartId },
      });
    }

    return order;
  });

  return getOrderById(app, createdOrder.id);
}

export async function getOrderById(app: FastifyInstance, orderId: string) {
  const order = await app.prisma.websiteOrder.findUnique({
    where: { id: orderId },
    include: {
      customer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          status: true,
          createdAt: true,
        },
      },
      items: {
        include: {
          product: {
            select: {
              id: true,
              title: true,
              slug: true,
              sku: true,
              images: { select: { url: true }, take: 1 },
            },
          },
        },
      },
      addresses: true,
      statusHistory: { orderBy: { createdAt: 'desc' } },
      payments: {
        include: {
          transactions: { orderBy: { createdAt: 'desc' } },
        },
        orderBy: { createdAt: 'desc' },
      },
      shipments: {
        orderBy: { createdAt: 'desc' },
      },
      refunds: { orderBy: { createdAt: 'desc' } },
      supportTickets: { select: { id: true, ticketNumber: true, subject: true, status: true, priority: true, createdAt: true } },
    },
  });

  if (!order) {
    throw new AppError('NOT_FOUND', `Order ${orderId} not found`, 404);
  }

  return order;
}

export async function getCustomerOrders(app: FastifyInstance, customerId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;

  const [orders, total] = await app.prisma.$transaction([
    app.prisma.websiteOrder.findMany({
      where: { customerId },
      include: {
        items: true,
        addresses: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    app.prisma.websiteOrder.count({ where: { customerId } }),
  ]);

  return {
    orders,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getWebsiteAdminOrders(app: FastifyInstance, input: AdminOrderQueryInput) {
  const websiteId = input.websiteId || (await getOrCreateDefaultWebsiteId(app));
  const skip = (input.page - 1) * input.limit;

  const where: Prisma.WebsiteOrderWhereInput = {
    websiteId,
    ...(input.status && { status: input.status }),
    ...(input.paymentStatus && { paymentStatus: input.paymentStatus }),
    ...(input.fulfillmentStatus && { fulfillmentStatus: input.fulfillmentStatus }),
    ...(input.search && {
      OR: [
        { orderNumber: { contains: input.search, mode: 'insensitive' } },
        { customerEmail: { contains: input.search, mode: 'insensitive' } },
        { customerPhone: { contains: input.search, mode: 'insensitive' } },
      ],
    }),
  };

  const [orders, total] = await app.prisma.$transaction([
    app.prisma.websiteOrder.findMany({
      where,
      include: {
        items: true,
        addresses: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: input.limit,
    }),
    app.prisma.websiteOrder.count({ where }),
  ]);

  return {
    orders,
    meta: {
      total,
      page: input.page,
      limit: input.limit,
      totalPages: Math.ceil(total / input.limit) || 1,
    },
  };
}

export async function updateOrderStatus(
  app: FastifyInstance,
  orderId: string,
  input: UpdateOrderStatusInput,
  changedByRole = 'ADMIN',
  changedById?: string
) {
  const existingOrder = await getOrderById(app, orderId);

  const updatedOrder = await app.prisma.$transaction(async (tx) => {
    const order = await tx.websiteOrder.update({
      where: { id: orderId },
      data: {
        ...(input.status && { status: input.status }),
        ...(input.paymentStatus && { paymentStatus: input.paymentStatus }),
        ...(input.fulfillmentStatus && { fulfillmentStatus: input.fulfillmentStatus }),
      },
    });

    if (input.status && input.status !== existingOrder.status) {
      await tx.websiteOrderStatusHistory.create({
        data: {
          orderId,
          fromStatus: existingOrder.status,
          toStatus: input.status,
          changedByRole,
          changedById: changedById || null,
          remarks: input.remarks || `Order status updated to ${input.status}`,
        },
      });
    }

    return order;
  });

  return getOrderById(app, updatedOrder.id);
}
