import crypto from 'crypto';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { UploadedImage } from '../../utils/cloudinary.js';
import { initSslCommerzSession } from '../../utils/sslcommerz.js';

interface ShippingInput {
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
}

const generateTranId = (): string => {
  const rand = crypto.randomBytes(3).toString('hex');
  return `TXN_${Date.now()}_${rand}`;
};

const generateOrderNumber = (): string => {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `ORD-${rand}-${Date.now().toString().slice(-4)}`;
};

export const checkout = async (userId: string, shipping: ShippingInput) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const cartItems = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: true,
    },
  });

  if (cartItems.length === 0) {
    throw new ApiError(400, 'Cart is empty');
  }

  for (const item of cartItems) {
    if (!item.product.isActive) {
      throw new ApiError(400, `Product "${item.product.title}" is no longer available`);
    }
    if (item.product.stock < item.quantity) {
      throw new ApiError(
        400,
        `Insufficient stock for "${item.product.title}" (available: ${item.product.stock})`
      );
    }
  }

  // Group items by providerId
  const byProvider = new Map<string, typeof cartItems>();
  let totalAmount = 0;

  for (const item of cartItems) {
    const list = byProvider.get(item.product.providerId) || [];
    list.push(item);
    byProvider.set(item.product.providerId, list);
    totalAmount += Number(item.product.price) * item.quantity;
  }

  const tranId = generateTranId();

  // ONE Prisma transaction: reserve stock + create Payment + create Orders & OrderItems
  const { payment, orders } = await prisma.$transaction(async (tx) => {
    for (const item of cartItems) {
      const updated = await tx.product.updateMany({
        where: {
          id: item.productId,
          isActive: true,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (updated.count === 0) {
        throw new ApiError(
          409,
          `Insufficient stock for "${item.product.title}"`
        );
      }
    }

    const createdPayment = await tx.payment.create({
      data: {
        userId,
        tranId,
        totalAmount,
        currency: 'BDT',
        status: 'PENDING',
        shippingName: shipping.shippingName,
        shippingPhone: shipping.shippingPhone,
        shippingAddress: shipping.shippingAddress,
        shippingCity: shipping.shippingCity,
      },
    });

    const createdOrders = [];
    for (const [providerId, items] of byProvider.entries()) {
      const subtotal = items.reduce(
        (sum, it) => sum + Number(it.product.price) * it.quantity,
        0
      );

      const order = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          paymentId: createdPayment.id,
          userId,
          providerId,
          status: 'PENDING_PAYMENT',
          subtotal,
          shippingName: shipping.shippingName,
          shippingPhone: shipping.shippingPhone,
          shippingAddress: shipping.shippingAddress,
          shippingCity: shipping.shippingCity,
          items: {
            create: items.map((it) => {
              const imgs =
                (it.product.images as unknown as UploadedImage[]) || [];
              return {
                productId: it.productId,
                title: it.product.title,
                image: imgs[0]?.url || null,
                unitPrice: it.product.price,
                quantity: it.quantity,
              };
            }),
          },
        },
        select: {
          id: true,
          orderNumber: true,
          providerId: true,
          subtotal: true,
        },
      });

      createdOrders.push(order);
    }

    return { payment: createdPayment, orders: createdOrders };
  });

  // Initialize SSLCommerz session
  try {
    const gatewayUrl = await initSslCommerzSession({
      total_amount: totalAmount.toFixed(2),
      currency: 'BDT',
      tran_id: tranId,
      success_url: `${env.BACKEND_URL}/api/v1/payments/success`,
      fail_url: `${env.BACKEND_URL}/api/v1/payments/fail`,
      cancel_url: `${env.BACKEND_URL}/api/v1/payments/cancel`,
      ipn_url: `${env.BACKEND_URL}/api/v1/payments/ipn`,
      cus_name: user.name,
      cus_email: user.email,
      cus_phone: shipping.shippingPhone,
      cus_add1: shipping.shippingAddress,
      cus_city: shipping.shippingCity,
      cus_postcode: '1000',
      cus_country: 'Bangladesh',
      shipping_method: 'YES',
      num_of_item: String(cartItems.reduce((sum, i) => sum + i.quantity, 0)),
      ship_name: shipping.shippingName,
      ship_add1: shipping.shippingAddress,
      ship_city: shipping.shippingCity,
      ship_country: 'Bangladesh',
      ship_postcode: '1000',
      product_name: 'PetHaven Order',
      product_category: 'Pet Supplies',
      product_profile: 'general',
    });

    return {
      paymentId: payment.id,
      tranId: payment.tranId,
      totalAmount: Number(payment.totalAmount).toFixed(2),
      gatewayUrl,
      orders: orders.map((o) => ({
        ...o,
        subtotal: Number(o.subtotal).toFixed(2),
      })),
    };
  } catch (err) {
    // Roll back stock, mark payment FAILED and orders CANCELLED
    await prisma.$transaction(async (tx) => {
      for (const item of cartItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED' },
      });
      await tx.order.updateMany({
        where: { paymentId: payment.id },
        data: { status: 'CANCELLED', cancelledAt: new Date() },
      });
    });

    if (err instanceof ApiError) throw err;
    throw new ApiError(502, 'Payment gateway initialization failed');
  }
};
