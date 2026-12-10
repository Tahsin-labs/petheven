import { prisma } from '../lib/prisma.js';

let isRunning = false;

export const cleanupPendingOrders = async (
  olderThanMinutes = 30
): Promise<number> => {
  if (isRunning) return 0;
  isRunning = true;

  try {
    const cutoff = new Date(Date.now() - olderThanMinutes * 60 * 1000);
    const staleOrders = await prisma.order.findMany({
      where: {
        status: 'PENDING_PAYMENT',
        createdAt: { lt: cutoff },
      },
      include: { items: true },
    });

    if (staleOrders.length === 0) return 0;

    const now = new Date();
    const paymentIds = [...new Set(staleOrders.map((o) => o.paymentId))];

    await prisma.$transaction(async (tx) => {
      for (const order of staleOrders) {
        const updated = await tx.order.updateMany({
          where: { id: order.id, status: 'PENDING_PAYMENT' },
          data: { status: 'CANCELLED', cancelledAt: now },
        });
        if (updated.count > 0) {
          for (const item of order.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
      }

      await tx.payment.updateMany({
        where: { id: { in: paymentIds }, status: 'PENDING' },
        data: { status: 'CANCELLED' },
      });
    });

    return staleOrders.length;
  } finally {
    isRunning = false;
  }
};
