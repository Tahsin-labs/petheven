import { prisma } from '../../lib/prisma.js';

export const getProviderStats = async (providerId: string) => {
  const [totalProducts, groupedOrders, deliveredRevenue, reviewStats] =
    await Promise.all([
      prisma.product.count({ where: { providerId } }),
      prisma.order.groupBy({
        by: ['status'],
        where: { providerId, status: { not: 'PENDING_PAYMENT' } },
        _count: { status: true },
      }),
      prisma.order.aggregate({
        where: { providerId, status: 'DELIVERED' },
        _sum: { subtotal: true },
      }),
      prisma.review.aggregate({
        where: { product: { providerId } },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

  const ordersByStatus = {
    CONFIRMED: 0,
    ON_THE_WAY: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  };

  let totalOrders = 0;
  for (const row of groupedOrders) {
    if (row.status in ordersByStatus) {
      ordersByStatus[row.status as keyof typeof ordersByStatus] =
        row._count.status;
      totalOrders += row._count.status;
    }
  }

  return {
    totalProducts,
    totalOrders,
    ordersByStatus,
    completedOrders: ordersByStatus.DELIVERED,
    cancelledOrders: ordersByStatus.CANCELLED,
    revenue: Number(deliveredRevenue._sum.subtotal ?? 0).toFixed(2),
    avgRating: Number((reviewStats._avg.rating ?? 0).toFixed(2)),
    ratingCount: reviewStats._count.rating,
  };
};
