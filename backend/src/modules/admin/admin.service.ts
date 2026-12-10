import { OrderStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { parsePagination } from '../../utils/pagination.js';
import { getProviderStats } from '../provider/provider.service.js';

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  address: true,
  businessName: true,
  avatarUrl: true,
  isBlocked: true,
  createdAt: true,
  updatedAt: true,
};

export const getAdminDashboard = async () => {
  const [
    totalUsers,
    totalProviders,
    totalProducts,
    groupedOrders,
    deliveredRevenue,
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'USER' } }),
    prisma.user.count({ where: { role: 'PROVIDER' } }),
    prisma.product.count(),
    prisma.order.groupBy({
      by: ['status'],
      where: { status: { not: 'PENDING_PAYMENT' } },
      _count: { status: true },
    }),
    prisma.order.aggregate({
      where: { status: 'DELIVERED' },
      _sum: { subtotal: true },
    }),
  ]);

  const ordersByStatus = {
    CONFIRMED: 0,
    ON_THE_WAY: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  };

  for (const row of groupedOrders) {
    if (row.status in ordersByStatus) {
      ordersByStatus[row.status as keyof typeof ordersByStatus] =
        row._count.status;
    }
  }

  return {
    totalUsers,
    totalProviders,
    totalProducts,
    ordersByStatus,
    totalRevenue: Number(deliveredRevenue._sum.subtotal ?? 0).toFixed(2),
  };
};

export const listUsers = async (query: {
  role?: Role;
  search?: string;
  isBlocked?: boolean;
  page?: number;
  limit?: number;
}) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const where: Prisma.UserWhereInput = {};

  if (query.role) where.role = query.role;
  if (query.isBlocked !== undefined) where.isBlocked = query.isBlocked;
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: safeUserSelect,
    }),
    prisma.user.count({ where }),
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

export const getUserDetails = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user.role === 'PROVIDER') {
    const stats = await getProviderStats(user.id);
    return { ...user, stats };
  }

  const [totalOrders, spent] = await Promise.all([
    prisma.order.count({
      where: { userId: user.id, status: { not: 'PENDING_PAYMENT' } },
    }),
    prisma.order.aggregate({
      where: { userId: user.id, status: 'DELIVERED' },
      _sum: { subtotal: true },
    }),
  ]);

  return {
    ...user,
    stats: {
      totalOrders,
      totalSpent: Number(spent._sum.subtotal ?? 0).toFixed(2),
    },
  };
};

export const updateUserBlockStatus = async (
  userId: string,
  isBlocked: boolean
) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user.role === 'ADMIN') {
    throw new ApiError(403, 'Cannot block or unblock an ADMIN');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: userId },
      data: { isBlocked },
      select: safeUserSelect,
    });

    if (isBlocked) {
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return updated;
  });
};

export const listProviders = async (query: {
  search?: string;
  page?: number;
  limit?: number;
}) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const where: Prisma.UserWhereInput = { role: 'PROVIDER' };

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
      { businessName: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [providers, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        businessName: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  const providerIds = providers.map((p) => p.id);
  if (providerIds.length === 0) {
    return {
      items: [],
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    };
  }

  const [productGroups, orderGroups, productRatings] = await Promise.all([
    prisma.product.groupBy({
      by: ['providerId'],
      where: { providerId: { in: providerIds } },
      _count: { id: true },
    }),
    prisma.order.groupBy({
      by: ['providerId', 'status'],
      where: {
        providerId: { in: providerIds },
        status: { in: ['DELIVERED', 'CANCELLED'] },
      },
      _count: { id: true },
    }),
    prisma.product.groupBy({
      by: ['providerId'],
      where: { providerId: { in: providerIds }, ratingCount: { gt: 0 } },
      _avg: { avgRating: true },
      _sum: { ratingCount: true },
    }),
  ]);

  const prodCountMap = new Map(
    productGroups.map((g) => [g.providerId, g._count.id])
  );
  const ratingMap = new Map(
    productRatings.map((r) => [
      r.providerId,
      {
        avgRating: Number((Number(r._avg.avgRating ?? 0)).toFixed(2)),
        ratingCount: r._sum.ratingCount ?? 0,
      },
    ])
  );

  const orderMap = new Map<
    string,
    { completedOrders: number; cancelledOrders: number }
  >();
  for (const row of orderGroups) {
    const entry = orderMap.get(row.providerId) || {
      completedOrders: 0,
      cancelledOrders: 0,
    };
    if (row.status === 'DELIVERED') entry.completedOrders = row._count.id;
    if (row.status === 'CANCELLED') entry.cancelledOrders = row._count.id;
    orderMap.set(row.providerId, entry);
  }

  const items = providers.map((p) => {
    const ord = orderMap.get(p.id) || {
      completedOrders: 0,
      cancelledOrders: 0,
    };
    const rat = ratingMap.get(p.id) || { avgRating: 0, ratingCount: 0 };
    return {
      ...p,
      productCount: prodCountMap.get(p.id) ?? 0,
      completedOrders: ord.completedOrders,
      cancelledOrders: ord.cancelledOrders,
      avgRating: rat.avgRating,
      ratingCount: rat.ratingCount,
    };
  });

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

export const getProviderDetails = async (providerId: string) => {
  const provider = await prisma.user.findFirst({
    where: { id: providerId, role: 'PROVIDER' },
    select: safeUserSelect,
  });

  if (!provider) {
    throw new ApiError(404, 'Provider not found');
  }

  const stats = await getProviderStats(providerId);
  return {
    ...provider,
    productCount: stats.totalProducts,
    totalOrders: stats.totalOrders,
    completedOrders: stats.completedOrders,
    cancelledOrders: stats.cancelledOrders,
    ordersByStatus: stats.ordersByStatus,
    revenue: stats.revenue,
    avgRating: stats.avgRating,
    ratingCount: stats.ratingCount,
  };
};

export const getProviderProductsAdmin = async (
  providerId: string,
  query: { page?: number; limit?: number }
) => {
  const provider = await prisma.user.findFirst({
    where: { id: providerId, role: 'PROVIDER' },
    select: { id: true },
  });

  if (!provider) {
    throw new ApiError(404, 'Provider not found');
  }

  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const where = { providerId };

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { category: { select: { id: true, name: true } } },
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

export const listAdminOrders = async (query: {
  status?: OrderStatus;
  providerId?: string;
  userId?: string;
  page?: number;
  limit?: number;
}) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const where: Prisma.OrderWhereInput = {};

  if (query.status) where.status = query.status;
  if (query.providerId) where.providerId = query.providerId;
  if (query.userId) where.userId = query.userId;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        provider: {
          select: { id: true, name: true, businessName: true },
        },
        items: true,
      },
    }),
    prisma.order.count({ where }),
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
