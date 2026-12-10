import { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { parsePagination } from '../../utils/pagination.js';
import { assertOrderTransition, buildOrderProgress } from './order.status.js';

export const listUserOrders = async (
  userId: string,
  query: { status?: OrderStatus; page?: number; limit?: number }
) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const where: Prisma.OrderWhereInput = {
    userId,
    status: query.status ? query.status : { not: 'PENDING_PAYMENT' },
  };

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        subtotal: true,
        createdAt: true,
        provider: {
          select: { id: true, name: true, businessName: true },
        },
        items: {
          select: {
            title: true,
            image: true,
            quantity: true,
            unitPrice: true,
          },
        },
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

export const getUserOrderDetails = async (userId: string, orderId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: {
      provider: { select: { id: true, name: true, businessName: true } },
      items: true,
      payment: { select: { tranId: true, status: true, paidAt: true } },
    },
  });

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  return {
    ...order,
    progress: buildOrderProgress(order),
  };
};

export const receiveUserOrder = async (userId: string, orderId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
  });

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  assertOrderTransition(order.status, 'DELIVERED');

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      status: 'DELIVERED',
      deliveredAt: new Date(),
    },
  });

  return {
    ...updated,
    progress: buildOrderProgress(updated),
  };
};

const cancelConfirmedOrder = async (
  where: Prisma.OrderWhereInput
) => {
  const order = await prisma.order.findFirst({
    where,
    include: { items: true },
  });

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  assertOrderTransition(order.status, 'CANCELLED');

  if (order.status !== 'CONFIRMED') {
    throw new ApiError(409, 'Only CONFIRMED orders can be cancelled');
  }

  return prisma.$transaction(async (tx) => {
    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }

    return tx.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });
  });
};

export const cancelUserOrder = async (userId: string, orderId: string) => {
  return cancelConfirmedOrder({ id: orderId, userId });
};

export const listProviderOrders = async (
  providerId: string,
  query: { status?: OrderStatus; page?: number; limit?: number }
) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const where: Prisma.OrderWhereInput = {
    providerId,
    status: query.status ? query.status : { not: 'PENDING_PAYMENT' },
  };

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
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

export const getProviderOrderDetails = async (
  providerId: string,
  orderId: string
) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, providerId },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      items: true,
      payment: { select: { tranId: true, status: true, paidAt: true } },
    },
  });

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  return order;
};

export const updateProviderOrderStatus = async (
  providerId: string,
  orderId: string,
  status: 'ON_THE_WAY'
) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, providerId },
  });

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  assertOrderTransition(order.status, status);

  return prisma.order.update({
    where: { id: order.id },
    data: {
      status,
      onTheWayAt: new Date(),
    },
  });
};

export const cancelProviderOrder = async (
  providerId: string,
  orderId: string
) => {
  return cancelConfirmedOrder({ id: orderId, providerId });
};
