import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { parsePagination } from '../../utils/pagination.js';

export const listProductReviews = async (
  productId: string,
  query: { page?: number; limit?: number }
) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const where = { productId };

  const [items, total] = await Promise.all([
    prisma.review.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        user: {
          select: {
            name: true,
            avatarUrl: true,
          },
        },
      },
    }),
    prisma.review.count({ where }),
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

export const createProductReview = async (
  userId: string,
  productId: string,
  data: { rating: number; comment?: string }
) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const deliveredOrder = await prisma.order.findFirst({
    where: {
      userId,
      status: 'DELIVERED',
      items: { some: { productId } },
    },
    select: { id: true },
  });

  if (!deliveredOrder) {
    throw new ApiError(
      403,
      'You can only review products from a delivered order'
    );
  }

  const existing = await prisma.review.findUnique({
    where: { userId_productId: { userId, productId } },
    select: { id: true },
  });

  if (existing) {
    throw new ApiError(409, 'You have already reviewed this product');
  }

  return prisma.$transaction(async (tx) => {
    const review = await tx.review.create({
      data: {
        userId,
        productId,
        rating: data.rating,
        comment: data.comment,
      },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        user: { select: { name: true, avatarUrl: true } },
      },
    });

    const stats = await tx.review.aggregate({
      where: { productId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await tx.product.update({
      where: { id: productId },
      data: {
        avgRating: Number((stats._avg.rating ?? 0).toFixed(2)),
        ratingCount: stats._count.rating,
      },
    });

    return review;
  });
};
