import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { validateSslCommerzPayment } from '../../utils/sslcommerz.js';

export const confirmPaymentSuccess = async (
  tranId: string,
  valId: string
): Promise<void> => {
  if (!tranId || !valId) {
    throw new ApiError(400, 'tran_id and val_id are required');
  }

  const payment = await prisma.payment.findUnique({
    where: { tranId },
  });

  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }

  // Idempotency: if already PAID, do nothing
  if (payment.status === 'PAID') {
    return;
  }

  const validation = await validateSslCommerzPayment(valId);

  const isValidStatus =
    validation.status === 'VALID' || validation.status === 'VALIDATED';
  const amountMatches =
    Math.abs(Number(validation.amount) - Number(payment.totalAmount)) < 0.01;
  const tranMatches = validation.tran_id === payment.tranId;
  const currencyMatches =
    !validation.currency || validation.currency === payment.currency;

  if (!isValidStatus || !amountMatches || !tranMatches || !currencyMatches) {
    throw new ApiError(400, 'Payment validation failed');
  }

  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: 'PAID' } },
      data: {
        status: 'PAID',
        valId: validation.val_id || valId,
        bankTranId: validation.bank_tran_id || null,
        cardType: validation.card_type || null,
        gatewayResponse: validation as unknown as Prisma.InputJsonValue,
        paidAt: now,
      },
    });

    if (updated.count === 0) return;

    await tx.order.updateMany({
      where: { paymentId: payment.id, status: 'PENDING_PAYMENT' },
      data: {
        status: 'CONFIRMED',
        confirmedAt: now,
      },
    });

    await tx.cartItem.deleteMany({
      where: { userId: payment.userId },
    });
  });
};

export const handlePaymentFailureOrCancel = async (
  tranId: string,
  targetStatus: 'FAILED' | 'CANCELLED'
): Promise<void> => {
  if (!tranId) return;

  const payment = await prisma.payment.findUnique({
    where: { tranId },
    include: {
      orders: {
        include: { items: true },
      },
    },
  });

  if (!payment) return;

  // Never override a PAID payment
  if (payment.status === 'PAID' || payment.status !== 'PENDING') {
    return;
  }

  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: 'PENDING' },
      data: { status: targetStatus },
    });

    if (updated.count === 0) return;

    for (const order of payment.orders) {
      if (order.status === 'PENDING_PAYMENT') {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }

    await tx.order.updateMany({
      where: { paymentId: payment.id, status: 'PENDING_PAYMENT' },
      data: { status: 'CANCELLED', cancelledAt: now },
    });
  });
};

export const getPaymentByTranId = async (userId: string, tranId: string) => {
  const payment = await prisma.payment.findFirst({
    where: { tranId, userId },
    select: {
      id: true,
      tranId: true,
      status: true,
      totalAmount: true,
      currency: true,
      paidAt: true,
      createdAt: true,
      orders: {
        select: {
          id: true,
          orderNumber: true,
          status: true,
          subtotal: true,
          providerId: true,
        },
      },
    },
  });

  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }

  return payment;
};
