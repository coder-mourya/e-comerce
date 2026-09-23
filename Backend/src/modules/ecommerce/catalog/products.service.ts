import type { FastifyInstance } from 'fastify';
import type { Prisma } from '@prisma/client';
import { AppError } from '../../../common/errors/app-error.js';
import {
  CreateProductInput,
  UpdateProductInput,
  ProductQueryInput,
  PublicProductQueryInput,
} from './products.schemas.js';
import { getOrCreateDefaultWebsiteId } from './categories.service.js';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function createProduct(app: FastifyInstance, input: CreateProductInput) {
  const websiteId = input.websiteId || (await getOrCreateDefaultWebsiteId(app));

  const slug = input.slug ? slugify(input.slug) : slugify(input.title);

  // Check duplicate slug
  const existingSlug = await app.prisma.websiteProduct.findFirst({
    where: { websiteId, slug },
  });
  if (existingSlug) {
    throw new AppError('CONFLICT', `Product with slug '${slug}' already exists for this website`, 409);
  }

  // Verify category if provided
  if (input.categoryId) {
    const cat = await app.prisma.websiteCategory.findUnique({
      where: { id: input.categoryId },
    });
    if (!cat || cat.websiteId !== websiteId) {
      throw new AppError('NOT_FOUND', 'Category not found', 404);
    }
  }

  // Create Product with nested Options, Variants, Images in a transaction
  return app.prisma.$transaction(async (tx) => {
    const product = await tx.websiteProduct.create({
      data: {
        websiteId,
        categoryId: input.categoryId || null,
        title: input.title,
        slug,
        description: input.description,
        specifications: input.specifications ? (input.specifications as Prisma.InputJsonValue) : undefined,
        brand: input.brand,
        tags: input.tags ? (input.tags as Prisma.InputJsonValue) : undefined,
        basePrice: input.basePrice,
        compareAtPrice: input.compareAtPrice,
        sku: input.sku,
        barcode: input.barcode,
        status: input.status,
        isVisible: input.isVisible,
        isFeatured: input.isFeatured,
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
        canonicalUrl: input.canonicalUrl,
      },
    });

    // Create Options and Option Values
    if (input.options && input.options.length > 0) {
      for (let i = 0; i < input.options.length; i++) {
        const opt = input.options[i];
        const createdOpt = await tx.websiteProductOption.create({
          data: {
            productId: product.id,
            name: opt.name,
            position: opt.position ?? i,
          },
        });

        for (let j = 0; j < opt.values.length; j++) {
          const val = opt.values[j];
          await tx.websiteProductOptionValue.create({
            data: {
              optionId: createdOpt.id,
              value: val.value,
              position: val.position ?? j,
            },
          });
        }
      }
    }

    // Create Variants
    if (input.variants && input.variants.length > 0) {
      for (let i = 0; i < input.variants.length; i++) {
        const varInput = input.variants[i];
        await tx.websiteProductVariant.create({
          data: {
            productId: product.id,
            title: varInput.title || `${product.title} - Variant ${i + 1}`,
            sku: varInput.sku || `${product.sku || 'SKU'}-${i + 1}`,
            barcode: varInput.barcode,
            price: varInput.price ?? input.basePrice,
            compareAtPrice: varInput.compareAtPrice,
            costPrice: varInput.costPrice,
            weight: varInput.weight,
            imageUrl: varInput.imageUrl,
            isAvailable: varInput.isAvailable ?? true,
            optionValues: (varInput.optionValues || {}) as Prisma.InputJsonValue,
          },
        });
      }
    } else {
      // Create a default single variant
      await tx.websiteProductVariant.create({
        data: {
          productId: product.id,
          title: 'Default Title',
          sku: input.sku || `SKU-${Date.now().toString().slice(-6)}`,
          barcode: input.barcode,
          price: input.basePrice,
          compareAtPrice: input.compareAtPrice,
          isAvailable: true,
          optionValues: {} as Prisma.InputJsonValue,
        },
      });
    }

    // Create Gallery Images
    if (input.images && input.images.length > 0) {
      for (let i = 0; i < input.images.length; i++) {
        const img = input.images[i];
        await tx.websiteProductImage.create({
          data: {
            productId: product.id,
            url: img.url,
            imageKey: img.imageKey,
            altText: img.altText,
            sortOrder: img.sortOrder ?? i,
            isPrimary: img.isPrimary ?? (i === 0),
          },
        });
      }
    }

    return tx.websiteProduct.findUnique({
      where: { id: product.id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        options: { include: { values: { orderBy: { position: 'asc' } } }, orderBy: { position: 'asc' } },
        variants: true,
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });
  });
}

export async function listProducts(app: FastifyInstance, query?: ProductQueryInput) {
  const websiteId = query?.websiteId || (await getOrCreateDefaultWebsiteId(app));
  const page = query?.page || 1;
  const limit = query?.limit || 20;
  const skip = (page - 1) * limit;

  const where: any = {
    websiteId,
  };

  if (query?.categoryId) {
    where.categoryId = query.categoryId;
  }

  if (query?.status) {
    where.status = query.status;
  }

  if (query?.isFeatured !== undefined) {
    where.isFeatured = query.isFeatured;
  }

  if (query?.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { sku: { contains: query.search, mode: 'insensitive' } },
      { brand: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [total, products] = await Promise.all([
    app.prisma.websiteProduct.count({ where }),
    app.prisma.websiteProduct.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { where: { isPrimary: true }, take: 1 },
        _count: {
          select: {
            variants: true,
            images: true,
          },
        },
      },
    }),
  ]);

  return {
    items: products,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getProductById(app: FastifyInstance, id: string) {
  const product = await app.prisma.websiteProduct.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      options: {
        orderBy: { position: 'asc' },
        include: {
          values: { orderBy: { position: 'asc' } },
        },
      },
      variants: {
        orderBy: { createdAt: 'asc' },
      },
      images: {
        orderBy: { sortOrder: 'asc' },
      },
    },
  });

  if (!product) {
    throw new AppError('NOT_FOUND', `Product not found with ID '${id}'`, 404);
  }

  return product;
}

export async function updateProduct(app: FastifyInstance, id: string, input: UpdateProductInput) {
  const existing = await getProductById(app, id);

  let slug = existing.slug;
  if (input.slug || input.title) {
    slug = input.slug ? slugify(input.slug) : slugify(input.title || existing.title);
    if (slug !== existing.slug) {
      const duplicateSlug = await app.prisma.websiteProduct.findFirst({
        where: { websiteId: existing.websiteId, slug, NOT: { id } },
      });
      if (duplicateSlug) {
        throw new AppError('CONFLICT', `Product with slug '${slug}' already exists`, 409);
      }
    }
  }

  return app.prisma.$transaction(async (tx) => {
    await tx.websiteProduct.update({
      where: { id },
      data: {
        ...(input.title ? { title: input.title } : {}),
        slug,
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.specifications !== undefined ? { specifications: (input.specifications || undefined) as Prisma.InputJsonValue } : {}),
        ...(input.brand !== undefined ? { brand: input.brand } : {}),
        ...(input.tags !== undefined ? { tags: (input.tags || undefined) as Prisma.InputJsonValue } : {}),
        ...(input.basePrice !== undefined ? { basePrice: input.basePrice } : {}),
        ...(input.compareAtPrice !== undefined ? { compareAtPrice: input.compareAtPrice } : {}),
        ...(input.sku !== undefined ? { sku: input.sku } : {}),
        ...(input.barcode !== undefined ? { barcode: input.barcode } : {}),
        ...(input.status ? { status: input.status } : {}),
        ...(input.isVisible !== undefined ? { isVisible: input.isVisible } : {}),
        ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
        ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle } : {}),
        ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription } : {}),
        ...(input.canonicalUrl !== undefined ? { canonicalUrl: input.canonicalUrl } : {}),
      },
    });

    // Update options if provided
    if (input.options) {
      await tx.websiteProductOption.deleteMany({ where: { productId: id } });
      for (let i = 0; i < input.options.length; i++) {
        const opt = input.options[i];
        const createdOpt = await tx.websiteProductOption.create({
          data: {
            productId: id,
            name: opt.name,
            position: opt.position ?? i,
          },
        });

        for (let j = 0; j < opt.values.length; j++) {
          const val = opt.values[j];
          await tx.websiteProductOptionValue.create({
            data: {
              optionId: createdOpt.id,
              value: val.value,
              position: val.position ?? j,
            },
          });
        }
      }
    }

    // Update variants if provided
    if (input.variants) {
      await tx.websiteProductVariant.deleteMany({ where: { productId: id } });
      for (let i = 0; i < input.variants.length; i++) {
        const varInput = input.variants[i];
        await tx.websiteProductVariant.create({
          data: {
            productId: id,
            title: varInput.title || `${input.title || existing.title} - Variant ${i + 1}`,
            sku: varInput.sku || `${input.sku || existing.sku || 'SKU'}-${i + 1}`,
            barcode: varInput.barcode,
            price: varInput.price ?? input.basePrice ?? Number(existing.basePrice),
            compareAtPrice: varInput.compareAtPrice,
            costPrice: varInput.costPrice,
            weight: varInput.weight,
            imageUrl: varInput.imageUrl,
            isAvailable: varInput.isAvailable ?? true,
            optionValues: (varInput.optionValues || {}) as Prisma.InputJsonValue,
          },
        });
      }
    }

    // Update images if provided
    if (input.images) {
      await tx.websiteProductImage.deleteMany({ where: { productId: id } });
      for (let i = 0; i < input.images.length; i++) {
        const img = input.images[i];
        await tx.websiteProductImage.create({
          data: {
            productId: id,
            url: img.url,
            imageKey: img.imageKey,
            altText: img.altText,
            sortOrder: img.sortOrder ?? i,
            isPrimary: img.isPrimary ?? (i === 0),
          },
        });
      }
    }

    return tx.websiteProduct.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        options: { include: { values: { orderBy: { position: 'asc' } } }, orderBy: { position: 'asc' } },
        variants: true,
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });
  });
}

export async function deleteProduct(app: FastifyInstance, id: string) {
  await getProductById(app, id);
  return app.prisma.websiteProduct.delete({
    where: { id },
  });
}

// ==========================================
// PUBLIC STOREFRONT PRODUCT DISCOVERY
// ==========================================

export async function getPublicProducts(app: FastifyInstance, query?: PublicProductQueryInput) {
  let websiteId = query?.websiteId;
  if (!websiteId && query?.websiteCode) {
    const site = await app.prisma.website.findUnique({ where: { code: query.websiteCode } });
    websiteId = site?.id;
  }
  if (!websiteId) {
    websiteId = await getOrCreateDefaultWebsiteId(app);
  }

  const page = query?.page || 1;
  const limit = query?.limit || 20;
  const skip = (page - 1) * limit;

  const where: any = {
    websiteId,
    status: 'ACTIVE',
    isVisible: true,
  };

  if (query?.categoryId) {
    where.categoryId = query.categoryId;
  } else if (query?.categorySlug) {
    const cat = await app.prisma.websiteCategory.findFirst({
      where: { websiteId, slug: query.categorySlug },
    });
    if (cat) {
      where.categoryId = cat.id;
    }
  }

  if (query?.brand) {
    where.brand = { equals: query.brand, mode: 'insensitive' };
  }

  if (query?.minPrice !== undefined || query?.maxPrice !== undefined) {
    where.basePrice = {};
    if (query.minPrice !== undefined) where.basePrice.gte = query.minPrice;
    if (query.maxPrice !== undefined) where.basePrice.lte = query.maxPrice;
  }

  if (query?.isFeatured !== undefined) {
    where.isFeatured = query.isFeatured;
  }

  if (query?.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
      { brand: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [total, products] = await Promise.all([
    app.prisma.websiteProduct.count({ where }),
    app.prisma.websiteProduct.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { id: true, name: true, slug: true, seoTitle: true, seoDescription: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        options: {
          orderBy: { position: 'asc' },
          include: { values: { orderBy: { position: 'asc' } } },
        },
        variants: {
          where: { isAvailable: true },
        },
      },
    }),
  ]);

  return {
    items: products,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getPublicProductBySlug(
  app: FastifyInstance,
  slug: string,
  websiteIdOrCode?: string
) {
  let websiteId = websiteIdOrCode;
  if (websiteIdOrCode && !websiteIdOrCode.includes('-')) {
    const site = await app.prisma.website.findUnique({ where: { code: websiteIdOrCode } });
    if (site) websiteId = site.id;
  }

  if (!websiteId) {
    websiteId = await getOrCreateDefaultWebsiteId(app);
  }

  const product = await app.prisma.websiteProduct.findFirst({
    where: {
      websiteId,
      slug,
      status: 'ACTIVE',
      isVisible: true,
    },
    include: {
      category: { select: { id: true, name: true, slug: true, seoTitle: true, seoDescription: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      options: {
        orderBy: { position: 'asc' },
        include: { values: { orderBy: { position: 'asc' } } },
      },
      variants: {
        where: { isAvailable: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!product) {
    throw new AppError('NOT_FOUND', `Product not found with slug '${slug}'`, 404);
  }

  return product;
}
