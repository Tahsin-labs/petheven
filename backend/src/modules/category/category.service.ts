import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { slugify } from '../../utils/slugify.js';

export const listCategories = async () => {
  return prisma.category.findMany({
    orderBy: { name: 'asc' },
  });
};

export const createCategory = async (name: string) => {
  const slug = slugify(name);
  const existing = await prisma.category.findFirst({
    where: {
      OR: [{ name: { equals: name, mode: 'insensitive' } }, { slug }],
    },
    select: { id: true },
  });

  if (existing) {
    throw new ApiError(409, 'Category already exists');
  }

  return prisma.category.create({
    data: { name, slug },
  });
};

export const updateCategory = async (id: string, name: string) => {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const slug = slugify(name);
  const duplicate = await prisma.category.findFirst({
    where: {
      id: { not: id },
      OR: [{ name: { equals: name, mode: 'insensitive' } }, { slug }],
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new ApiError(409, 'Category name already exists');
  }

  return prisma.category.update({
    where: { id },
    data: { name, slug },
  });
};

export const deleteCategory = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  if (category._count.products > 0) {
    throw new ApiError(409, 'Cannot delete category with existing products');
  }

  await prisma.category.delete({ where: { id } });
};
