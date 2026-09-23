import type { FastifyInstance } from 'fastify';
import { AppError } from '../../../common/errors/app-error.js';
import { CartItemInput, CartMergeInput, UpdateCartItemInput } from './cart.schemas.js';

export async function getOrCreateCustomerCart(app: FastifyInstance, customerId: string) {
  const customer = await app.prisma.websiteCustomer.findUnique({
    where: { id: customerId },
  });
  if (!customer) {
    throw new AppError('NOT_FOUND', 'Customer account not found.', 404);
  }

  let cart = await app.prisma.websiteCart.findFirst({
    where: { websiteId: customer.websiteId, customerId },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              title: true,
              slug: true,
              basePrice: true,
              compareAtPrice: true,
              images: { take: 1, select: { url: true } },
            },
          },
          variant: {
            select: {
              id: true,
              sku: true,
              price: true,
              compareAtPrice: true,
              optionValues: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!cart) {
    cart = await app.prisma.websiteCart.create({
      data: {
        websiteId: customer.websiteId,
        customerId,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                title: true,
                slug: true,
                basePrice: true,
                compareAtPrice: true,
                images: { take: 1, select: { url: true } },
              },
            },
            variant: {
              select: {
                id: true,
                sku: true,
                price: true,
                compareAtPrice: true,
                optionValues: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  return cart;
}

export async function getCustomerCart(app: FastifyInstance, customerId: string) {
  const cart = await getOrCreateCustomerCart(app, customerId);

  // Compute calculated subtotal and totals
  let subtotal = 0;
  const items = cart.items.map((item: any) => {
    const unitPrice = Number(
      item.variant?.price || item.product.compareAtPrice || item.product.basePrice || 0
    );
    const itemTotal = unitPrice * item.quantity;
    subtotal += itemTotal;

    return {
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
      unitPrice,
      itemTotal,
      product: {
        id: item.product.id,
        title: item.product.title,
        slug: item.product.slug,
        thumbnailUrl: item.product.images[0]?.url || null,
      },
      variant: item.variant
        ? {
            id: item.variant.id,
            sku: item.variant.sku,
            options: item.variant.optionValues,
          }
        : null,
    };
  });

  return {
    id: cart.id,
    websiteId: cart.websiteId,
    customerId: cart.customerId,
    totalItems: items.reduce((acc: number, curr: any) => acc + curr.quantity, 0),
    subtotal,
    items,
  };
}

export async function addCartItem(app: FastifyInstance, customerId: string, input: CartItemInput) {
  const cart = await getOrCreateCustomerCart(app, customerId);

  // Validate product existence
  const product = await app.prisma.websiteProduct.findFirst({
    where: { id: input.productId, websiteId: cart.websiteId },
  });
  if (!product) {
    throw new AppError('NOT_FOUND', 'Product not found or not available on this website.', 404);
  }

  // Validate variant if provided
  if (input.variantId) {
    const variant = await app.prisma.websiteProductVariant.findFirst({
      where: { id: input.variantId, productId: input.productId },
    });
    if (!variant) {
      throw new AppError('NOT_FOUND', 'Product variant not found.', 404);
    }
  }

  // Validate inventory stock
  const inventory = await app.prisma.websiteInventory.findFirst({
    where: {
      productId: input.productId,
      variantId: input.variantId || null,
    },
  });

  if (inventory && inventory.trackQuantity && !inventory.allowBackorder) {
    if (inventory.quantity < input.quantity) {
      throw new AppError(
        'VALIDATION_ERROR',
        `Insufficient stock. Only ${inventory.quantity} units available.`,
        400
      );
    }
  }

  // Upsert line item
  const existingItem = cart.items.find(
    (i: any) => i.productId === input.productId && (i.variantId || null) === (input.variantId || null)
  );

  if (existingItem) {
    await app.prisma.websiteCartItem.update({
      where: { id: existingItem.id },
      data: { quantity: existingItem.quantity + input.quantity },
    });
  } else {
    await app.prisma.websiteCartItem.create({
      data: {
        cartId: cart.id,
        productId: input.productId,
        variantId: input.variantId || null,
        quantity: input.quantity,
      },
    });
  }

  return getCustomerCart(app, customerId);
}

export async function updateCartItem(
  app: FastifyInstance,
  customerId: string,
  itemId: string,
  input: UpdateCartItemInput
) {
  const cart = await getOrCreateCustomerCart(app, customerId);
  const existingItem = cart.items.find((i: any) => i.id === itemId);

  if (!existingItem) {
    throw new AppError('NOT_FOUND', 'Cart item not found.', 404);
  }

  await app.prisma.websiteCartItem.update({
    where: { id: itemId },
    data: { quantity: input.quantity },
  });

  return getCustomerCart(app, customerId);
}

export async function removeCartItem(app: FastifyInstance, customerId: string, itemId: string) {
  const cart = await getOrCreateCustomerCart(app, customerId);
  const existingItem = cart.items.find((i: any) => i.id === itemId);

  if (!existingItem) {
    throw new AppError('NOT_FOUND', 'Cart item not found.', 404);
  }

  await app.prisma.websiteCartItem.delete({
    where: { id: itemId },
  });

  return getCustomerCart(app, customerId);
}

export async function mergeCustomerCart(app: FastifyInstance, customerId: string, input: CartMergeInput) {
  const cart = await getOrCreateCustomerCart(app, customerId);

  if (!input.items || input.items.length === 0) {
    return getCustomerCart(app, customerId);
  }

  await app.prisma.$transaction(async (tx) => {
    for (const incomingItem of input.items) {
      // 1. Validate Product
      const product = await tx.websiteProduct.findFirst({
        where: { id: incomingItem.productId, websiteId: cart.websiteId, status: 'ACTIVE' },
      });
      if (!product) continue; // Skip invalid or inactive products

      // 2. Validate Variant if provided
      if (incomingItem.variantId) {
        const variant = await tx.websiteProductVariant.findFirst({
          where: { id: incomingItem.variantId, productId: incomingItem.productId },
        });
        if (!variant) continue;
      }

      // 3. Validate Stock & Inventory
      const inventory = await tx.websiteInventory.findFirst({
        where: {
          productId: incomingItem.productId,
          variantId: incomingItem.variantId || null,
        },
      });

      // Find existing item in customer's cart
      const existingLineItem = await tx.websiteCartItem.findFirst({
        where: {
          cartId: cart.id,
          productId: incomingItem.productId,
          variantId: incomingItem.variantId || null,
        },
      });

      const currentQtyInCart = existingLineItem ? existingLineItem.quantity : 0;
      let targetQty = currentQtyInCart + incomingItem.quantity;

      // Cap at inventory max stock if trackQuantity is true and backorder is disabled
      if (inventory && inventory.trackQuantity && !inventory.allowBackorder) {
        if (inventory.quantity <= 0) {
          continue; // Skip out-of-stock items
        }
        targetQty = Math.min(targetQty, inventory.quantity);
      }

      if (existingLineItem) {
        await tx.websiteCartItem.update({
          where: { id: existingLineItem.id },
          data: { quantity: targetQty },
        });
      } else {
        await tx.websiteCartItem.create({
          data: {
            cartId: cart.id,
            productId: incomingItem.productId,
            variantId: incomingItem.variantId || null,
            quantity: targetQty,
          },
        });
      }
    }
  });

  return getCustomerCart(app, customerId);
}
