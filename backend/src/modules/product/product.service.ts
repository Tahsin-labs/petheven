import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  deleteByPublicId,
  UploadedImage,
  uploadBuffer,
} from '../../utils/cloudinary.js';
import { parsePagination } from '../../utils/pagination.js';

export const listPublicProducts = async (query: {
  search?: string;
  categoryId?: string;
  providerId?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'createdAt' | 'price' | 'avgRating';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const where: Prisma.ProductWhereInput = { isActive: true };

  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
    ];
  }
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.providerId) where.providerId = query.providerId;

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
    };
  }

  const sortBy = query.sortBy || 'createdAt';
  const order = query.order || 'desc';

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: order },
      include: {
        category: { select: { id: true, name: true } },
        provider: { select: { id: true, name: true, businessName: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

export const getPublicProductById = async (id: string) => {
  const product = await prisma.product.findFirst({
    where: { id, isActive: true },
    include: {
      category: { select: { id: true, name: true } },
      provider: { select: { id: true, name: true, businessName: true } },
    },
  });

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const providerStats = await prisma.product.aggregate({
    where: { providerId: product.providerId },
    _sum: { ratingCount: true },
    _avg: { avgRating: true },
  });

  return {
    ...product,
    provider: {
      ...product.provider,
      avgRating: Number(providerStats._avg.avgRating ?? 0),
      ratingCount: providerStats._sum.ratingCount ?? 0,
    },
  };
};

export const createProviderProduct = async (
  providerId: string,
  data: {
    title: string;
    description: string;
    price: number;
    stock: number;
    categoryId: string;
  },
  files: Express.Multer.File[]
) => {
  if (!files || files.length < 1 || files.length > 5) {
    throw new ApiError(400, 'Please upload between 1 and 5 product images');
  }

  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
    select: { id: true },
  });
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const uploadedImages = await Promise.all(
    files.map((file) => uploadBuffer(file.buffer, 'pethaven/products'))
  );

  return prisma.product.create({
    data: {
      providerId,
      categoryId: data.categoryId,
      title: data.title,
      description: data.description,
      price: data.price,
      stock: data.stock,
      images: uploadedImages as unknown as Prisma.InputJsonValue,
    },
    include: {
      category: { select: { id: true, name: true } },
    },
  });
};

export const listProviderProducts = async (
  providerId: string,
  query: {
    search?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }
) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const where: Prisma.ProductWhereInput = { providerId };

  if (query.isActive !== undefined) {
    where.isActive = query.isActive;
  }
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { id: true, name: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

export const updateProviderProduct = async (
  providerId: string,
  productId: string,
  data: {
    title?: string;
    description?: string;
    price?: number;
    stock?: number;
    categoryId?: string;
    isActive?: boolean;
    removeImageIds?: string;
  },
  files: Express.Multer.File[]
) => {
  const product = await prisma.product.findFirst({
    where: { id: productId, providerId },
  });

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  if (data.categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new ApiError(404, 'Category not found');
    }
  }

  let currentImages = (product.images as unknown as UploadedImage[]) || [];
  let removeIds: string[] = [];

  if (data.removeImageIds) {
    try {
      const parsed = JSON.parse(data.removeImageIds);
      if (!Array.isArray(parsed)) {
        throw new Error('removeImageIds must be a JSON array');
      }
      removeIds = parsed.map(String);
    } catch {
      throw new ApiError(400, 'removeImageIds must be a valid JSON array string');
    }
  }

  const remainingImages = currentImages.filter(
    (img) => !removeIds.includes(img.publicId)
  );
  const newFiles = files || [];

  if (remainingImages.length + newFiles.length > 5) {
    throw new ApiError(400, 'A product can have at most 5 images');
  }
  if (remainingImages.length + newFiles.length < 1) {
    throw new ApiError(400, 'A product must have at least 1 image');
  }

  const uploadedNew = await Promise.all(
    newFiles.map((file) => uploadBuffer(file.buffer, 'pethaven/products'))
  );

  for (const publicId of removeIds) {
    await deleteByPublicId(publicId).catch(() => undefined);
  }

  const finalImages = [...remainingImages, ...uploadedNew];

  return prisma.product.update({
    where: { id: productId },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.price !== undefined ? { price: data.price } : {}),
      ...(data.stock !== undefined ? { stock: data.stock } : {}),
      ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      images: finalImages as unknown as Prisma.InputJsonValue,
    },
    include: {
      category: { select: { id: true, name: true } },
    },
  });
};

export const softDeleteProviderProduct = async (
  providerId: string,
  productId: string
) => {
  const product = await prisma.product.findFirst({
    where: { id: productId, providerId },
    select: { id: true },
  });

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  await prisma.$transaction([
    prisma.product.update({
      where: { id: productId },
      data: { isActive: false },
    }),
    prisma.cartItem.deleteMany({
      where: { productId },
    }),
  ]);
};
