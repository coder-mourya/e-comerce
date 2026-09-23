import type { FastifyInstance } from 'fastify';
import { AppError } from '../../../common/errors/app-error.js';
import { CreateCategoryInput, UpdateCategoryInput, CategoryQueryInput } from './categories.schemas.js';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function getOrCreateDefaultWebsiteId(app: FastifyInstance): Promise<string> {
  const website = await app.prisma.website.findFirst({
    orderBy: { createdAt: 'asc' },
  });
  if (!website) {
    const created = await app.prisma.website.create({
      data: {
        name: 'Dental Store India',
        code: 'dental-in',
        status: 'ACTIVE',
        currency: 'INR',
      },
    });
    return created.id;
  }
  return website.id;
}

export async function createCategory(app: FastifyInstance, input: CreateCategoryInput) {
  const websiteId = input.websiteId || (await getOrCreateDefaultWebsiteId(app));

  const slug = input.slug ? slugify(input.slug) : slugify(input.name);

  // Check unique slug within website
  const existingSlug = await app.prisma.websiteCategory.findFirst({
    where: { websiteId, slug },
  });
  if (existingSlug) {
    throw new AppError('CONFLICT', `Category with slug '${slug}' already exists for this website`, 409);
  }

  // Check parent category if provided
  if (input.parentId) {
    const parent = await app.prisma.websiteCategory.findUnique({
      where: { id: input.parentId },
    });
    if (!parent || parent.websiteId !== websiteId) {
      throw new AppError('NOT_FOUND', 'Parent category not found', 404);
    }
  }

  return app.prisma.websiteCategory.create({
    data: {
      websiteId,
      parentId: input.parentId || null,
      name: input.name,
      slug,
      description: input.description,
      imageUrl: input.imageUrl,
      sortOrder: input.sortOrder ?? 0,
      isVisible: input.isVisible ?? true,
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
    },
    include: {
      parent: {
        select: { id: true, name: true, slug: true },
      },
    },
  });
}

export async function listCategories(app: FastifyInstance, query?: CategoryQueryInput) {
  const websiteId = query?.websiteId || (await getOrCreateDefaultWebsiteId(app));

  const where: any = {
    websiteId,
  };

  if (query?.isVisible !== undefined) {
    where.isVisible = query.isVisible;
  }

  const allCategories = await app.prisma.websiteCategory.findMany({
    where,
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      parent: {
        select: { id: true, name: true, slug: true },
      },
      _count: {
        select: {
          products: true,
          children: true,
        },
      },
    },
  });

  // Build nested tree structure for top-level categories
  const categoryMap = new Map<string, any>();
  allCategories.forEach((cat) => {
    categoryMap.set(cat.id, { ...cat, children: [] });
  });

  const tree: any[] = [];
  categoryMap.forEach((cat) => {
    if (cat.parentId && categoryMap.has(cat.parentId)) {
      categoryMap.get(cat.parentId).children.push(cat);
    } else if (!cat.parentId) {
      tree.push(cat);
    }
  });

  return {
    flat: allCategories,
    tree,
  };
}

export async function getCategoryById(app: FastifyInstance, id: string) {
  const category = await app.prisma.websiteCategory.findUnique({
    where: { id },
    include: {
      parent: {
        select: { id: true, name: true, slug: true },
      },
      children: {
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          _count: { select: { products: true } },
        },
      },
      _count: {
        select: { products: true },
      },
    },
  });

  if (!category) {
    throw new AppError('NOT_FOUND', `Category not found with ID '${id}'`, 404);
  }

  return category;
}

export async function updateCategory(app: FastifyInstance, id: string, input: UpdateCategoryInput) {
  const existing = await getCategoryById(app, id);

  let slug = existing.slug;
  if (input.slug || input.name) {
    slug = input.slug ? slugify(input.slug) : slugify(input.name || existing.name);
    if (slug !== existing.slug) {
      const duplicateSlug = await app.prisma.websiteCategory.findFirst({
        where: { websiteId: existing.websiteId, slug, NOT: { id } },
      });
      if (duplicateSlug) {
        throw new AppError('CONFLICT', `Category with slug '${slug}' already exists`, 409);
      }
    }
  }

  if (input.parentId && input.parentId !== existing.parentId) {
    if (input.parentId === id) {
      throw new AppError('BAD_REQUEST', 'Category cannot be its own parent', 400);
    }
    const parent = await app.prisma.websiteCategory.findUnique({
      where: { id: input.parentId },
    });
    if (!parent || parent.websiteId !== existing.websiteId) {
      throw new AppError('NOT_FOUND', 'Parent category not found', 404);
    }
  }

  return app.prisma.websiteCategory.update({
    where: { id },
    data: {
      ...(input.name ? { name: input.name } : {}),
      slug,
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.isVisible !== undefined ? { isVisible: input.isVisible } : {}),
      ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle } : {}),
      ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription } : {}),
    },
    include: {
      parent: {
        select: { id: true, name: true, slug: true },
      },
    },
  });
}

export async function deleteCategory(app: FastifyInstance, id: string) {
  await getCategoryById(app, id);

  // Reset parentId for children to null
  await app.prisma.websiteCategory.updateMany({
    where: { parentId: id },
    data: { parentId: null },
  });

  return app.prisma.websiteCategory.delete({
    where: { id },
  });
}
