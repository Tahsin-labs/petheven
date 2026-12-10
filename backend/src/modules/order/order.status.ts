import { OrderStatus } from '@prisma/client';
import { ApiError } from '../../utils/ApiError.js';

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['ON_THE_WAY', 'CANCELLED'],
  ON_THE_WAY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export const assertOrderTransition = (
  current: OrderStatus,
  next: OrderStatus
): void => {
  const allowed = ALLOWED_TRANSITIONS[current] || [];
  if (!allowed.includes(next)) {
    throw new ApiError(
      409,
      `Invalid order status transition from ${current} to ${next}`
    );
  }
};

export const buildOrderProgress = (order: {
  status: OrderStatus;
  confirmedAt: Date | null;
  onTheWayAt: Date | null;
  deliveredAt: Date | null;
}) => {
  if (order.status === 'CANCELLED' || order.status === 'PENDING_PAYMENT') {
    return null;
  }

  const isConfirmed =
    order.status === 'CONFIRMED' ||
    order.status === 'ON_THE_WAY' ||
    order.status === 'DELIVERED';
  const isOnTheWay =
    order.status === 'ON_THE_WAY' || order.status === 'DELIVERED';
  const isDelivered = order.status === 'DELIVERED';

  const currentStep = isDelivered ? 3 : isOnTheWay ? 2 : 1;
  const percent = isDelivered ? 100 : isOnTheWay ? 66 : 33;

  return {
    steps: [
      {
        key: 'CONFIRMED',
        label: 'Order Confirmed',
        completed: isConfirmed,
        at: order.confirmedAt,
      },
      {
        key: 'ON_THE_WAY',
        label: 'On the Way',
        completed: isOnTheWay,
        at: order.onTheWayAt,
      },
      {
        key: 'DELIVERED',
        label: 'Delivered',
        completed: isDelivered,
        at: order.deliveredAt,
      },
    ],
    currentStep,
    percent,
  };
};
