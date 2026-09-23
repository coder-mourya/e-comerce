import type { FastifyInstance } from 'fastify';
import type { Prisma } from '@prisma/client';
import { AppError } from '../../../common/errors/app-error.js';
import {
  AdjustStockInput,
  InventoryQueryInput,
  InventoryLogQueryInput,
} from './inventory.schemas.js';

export async function getOrCreateDefaultWebsiteId(app: FastifyInstance): Promise<string> {
  const defaultWebsite = await app.prisma.website.findFirst({
    orderBy: { createdAt: 'asc' },
  });
  if (!defaultWebsite) {
    throw new AppError('NOT_FOUND', 'No website instance found. Please create a website first.', 404);
  }
  return defaultWebsite.id;
}

export async function listInventory(app: FastifyInstance, query?: InventoryQueryInput) {
  let websiteId = query?.websiteId;
  if (!websiteId) {
    websiteId = await getOrCreateDefaultWebsiteId(app);
  }

  const page = query?.page || 1;
  const limit = query?.limit || 20;
  const skip = (page - 1) * limit;

  const where: Prisma.WebsiteInventoryWhereInput = {
    websiteId,
  };

  if (query?.productId) {
    where.productId = query.productId;
  }

  if (query?.search) {
    where.OR = [
      { product: { title: { contains: query.search, mode: 'insensitive' } } },
      { variant: { title: { contains: query.search, mode: 'insensitive' } } },
      { variant: { sku: { contains: query.search, mode: 'insensitive' } } },
    ];
  }

  if (query?.lowStockOnly) {
    // Items where quantity <= lowStockThreshold and trackQuantity is true
    where.trackQuantity = true;
    where.AND = [
      {
        quantity: {
          lte: app.prisma.websiteInventory.fields.lowStockThreshold,
        },
      },
    ];
  }

  const [items, total] = await Promise.all([
    app.prisma.websiteInventory.findMany({
      where,
      skip,
      take: limit,
      orderBy: { updatedAt: 'desc' },
      include: {
        product: {
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            basePrice: true,
            images: {
              take: 1,
              orderBy: { sortOrder: 'asc' },
              select: { url: true },
            },
          },
        },
        variant: {
          select: {
            id: true,
            title: true,
            sku: true,
            price: true,
            imageUrl: true,
            isAvailable: true,
          },
        },
      },
    }),
    app.prisma.websiteInventory.count({ where }),
  ]);

  const formattedItems = items.map((item) => {
    const isLowStock = item.trackQuantity && item.quantity <= item.lowStockThreshold && item.quantity > 0;
    const isOutOfStock = item.trackQuantity && item.quantity <= 0;

    let stockStatus: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' = 'IN_STOCK';
    if (isOutOfStock) stockStatus = 'OUT_OF_STOCK';
    else if (isLowStock) stockStatus = 'LOW_STOCK';

    return {
      ...item,
      stockStatus,
      isLowStock,
      isOutOfStock,
    };
  });

  return {
    items: formattedItems,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getLowStockItems(app: FastifyInstance, websiteId?: string) {
  let activeWebsiteId = websiteId;
  if (!activeWebsiteId) {
    activeWebsiteId = await getOrCreateDefaultWebsiteId(app);
  }

  const items = await app.prisma.websiteInventory.findMany({
    where: {
      websiteId: activeWebsiteId,
      trackQuantity: true,
    },
    orderBy: { quantity: 'asc' },
    include: {
      product: {
        select: {
          id: true,
          title: true,
          slug: true,
          images: {
            take: 1,
            orderBy: { sortOrder: 'asc' },
            select: { url: true },
          },
        },
      },
      variant: {
        select: {
          id: true,
          title: true,
          sku: true,
        },
      },
    },
  });

  // Filter items where quantity <= lowStockThreshold in JS for accuracy
  const lowStockItems = items
    .filter((i) => i.quantity <= i.lowStockThreshold)
    .map((item) => ({
      ...item,
      isOutOfStock: item.quantity <= 0,
    }));

  return {
    count: lowStockItems.length,
    items: lowStockItems,
  };
}

export async function adjustStock(app: FastifyInstance, input: AdjustStockInput, currentUserId?: string) {
  const website = await app.prisma.website.findUnique({
    where: { id: input.websiteId },
  });
  if (!website) {
    throw new AppError('NOT_FOUND', 'Website instance not found.', 404);
  }

  const product = await app.prisma.websiteProduct.findUnique({
    where: { id: input.productId },
  });
  if (!product) {
    throw new AppError('NOT_FOUND', 'Product not found.', 404);
  }

  return app.prisma.$transaction(async (tx) => {
    // Find or create inventory record for this product/variant
    let inventory = await tx.websiteInventory.findFirst({
      where: {
        websiteId: input.websiteId,
        productId: input.productId,
        variantId: input.variantId || null,
      },
    });

    if (!inventory) {
      inventory = await tx.websiteInventory.create({
        data: {
          websiteId: input.websiteId,
          productId: input.productId,
          variantId: input.variantId || null,
          quantity: 0,
          lowStockThreshold: input.lowStockThreshold ?? 5,
          trackQuantity: input.trackQuantity ?? true,
          allowBackorder: input.allowBackorder ?? false,
          backorderLimit: input.backorderLimit !== undefined ? input.backorderLimit : 10,
        },
      });
    }

    const currentQty = inventory.quantity;
    let newQty = currentQty;

    if (input.changeType === 'STOCK_IN' || input.changeType === 'RETURN_RESTOCK' || input.changeType === 'ORDER_CANCELLATION') {
      newQty = currentQty + Math.abs(input.quantityDelta);
    } else if (input.changeType === 'STOCK_OUT' || input.changeType === 'ORDER_FULFILLMENT' || input.changeType === 'ORDER_RESERVATION') {
      newQty = currentQty - Math.abs(input.quantityDelta);
    } else if (input.changeType === 'ADJUSTMENT') {
      newQty = input.quantityDelta; // Direct overwrite
    }

    const isBackorderAllowed = input.allowBackorder !== undefined ? input.allowBackorder : inventory.allowBackorder;
    const effectiveLimit = input.backorderLimit !== undefined ? input.backorderLimit : inventory.backorderLimit;

    if (newQty < 0) {
      if (!isBackorderAllowed) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Stock cannot be negative (${newQty}). Enable backorders to allow pre-orders when stock is zero.`,
          400
        );
      }
      if (effectiveLimit !== null && effectiveLimit !== undefined && Math.abs(newQty) > effectiveLimit) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Stock cannot exceed the maximum backorder limit of ${effectiveLimit} units (requested: ${newQty}).`,
          400
        );
      }
    }

    const actualDelta = newQty - currentQty;

    // Update inventory quantity and settings
    const updatedInventory = await tx.websiteInventory.update({
      where: { id: inventory.id },
      data: {
        quantity: newQty,
        ...(input.lowStockThreshold !== undefined ? { lowStockThreshold: input.lowStockThreshold } : {}),
        ...(input.trackQuantity !== undefined ? { trackQuantity: input.trackQuantity } : {}),
        ...(input.allowBackorder !== undefined ? { allowBackorder: input.allowBackorder } : {}),
        ...(input.backorderLimit !== undefined ? { backorderLimit: input.backorderLimit } : {}),
      },
      include: {
        product: { select: { id: true, title: true, slug: true } },
        variant: { select: { id: true, title: true, sku: true } },
      },
    });

    // Create immutable audit log
    await tx.websiteInventoryLog.create({
      data: {
        websiteId: input.websiteId,
        inventoryId: inventory.id,
        changeType: input.changeType,
        quantityDelta: actualDelta,
        quantityAfter: newQty,
        note: input.note,
        createdById: currentUserId || null,
      },
    });

    return updatedInventory;
  });
}

export async function getInventoryLogs(app: FastifyInstance, query?: InventoryLogQueryInput) {
  let websiteId = query?.websiteId;
  if (!websiteId) {
    websiteId = await getOrCreateDefaultWebsiteId(app);
  }

  const page = query?.page || 1;
  const limit = query?.limit || 20;
  const skip = (page - 1) * limit;

  const where: Prisma.WebsiteInventoryLogWhereInput = {
    websiteId,
  };

  if (query?.inventoryId) {
    where.inventoryId = query.inventoryId;
  }

  if (query?.changeType) {
    where.changeType = query.changeType;
  }

  if (query?.productId) {
    where.inventory = { productId: query.productId };
  }

  const [logs, total] = await Promise.all([
    app.prisma.websiteInventoryLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        inventory: {
          include: {
            product: { select: { id: true, title: true, slug: true } },
            variant: { select: { id: true, title: true, sku: true } },
          },
        },
      },
    }),
    app.prisma.websiteInventoryLog.count({ where }),
  ]);

  return {
    items: logs,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}
