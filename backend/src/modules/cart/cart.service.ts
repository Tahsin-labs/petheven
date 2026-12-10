import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { UploadedImage } from '../../utils/cloudinary.js';

export const getCart = async (userId: string) => {
  const cartItems = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: {
        select: {
          id: true,
          title: true,
          price: true,
          stock: true,
          images: true,
          isActive: true,
        },
      },
    },
  });

  const activeItems = cartItems.filter((item) => item.product.isActive);

  let totalItems = 0;
  let subtotal = 0;

  const items = activeItems.map((item) => {
    const unitPrice = Number(item.product.price);
    const lineTotal = unitPrice * item.quantity;
    totalItems += item.quantity;
    subtotal += lineTotal;
    const images = (item.product.images as unknown as UploadedImage[]) || [];

    return {
      productId: item.productId,
      title: item.product.title,
      image: images[0]?.url || null,
      unitPrice: unitPrice.toFixed(2),
      quantity: item.quantity,
      stock: item.product.stock,
      lineTotal: lineTotal.toFixed(2),
    };
  });

  return {
    items,
    totalItems,
    subtotal: subtotal.toFixed(2),
  };
};

export const addCartItem = async (
  userId: string,
  productId: string,
  quantity: number
) => {
  const product = await prisma.product.findFirst({
    where: { id: productId, isActive: true },
    select: { id: true, stock: true },
  });

  if (!product) {
    throw new ApiError(404, 'Product not found or inactive');
  }

  const existing = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId, productId } },
  });

  const newQty = (existing?.quantity || 0) + quantity;
  if (newQty > product.stock) {
    throw new ApiError(400, `Requested quantity exceeds available stock (${product.stock})`);
  }

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: newQty },
    });
  } else {
    await prisma.cartItem.create({
      data: { userId, productId, quantity: newQty },
    });
  }

  return getCart(userId);
};

export const updateCartItem = async (
  userId: string,
  productId: string,
  quantity: number
) => {
  const existing = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId, productId } },
    include: { product: { select: { stock: true, isActive: true } } },
  });

  if (!existing || !existing.product.isActive) {
    throw new ApiError(404, 'Cart item not found');
  }

  if (quantity > existing.product.stock) {
    throw new ApiError(
      400,
      `Requested quantity exceeds available stock (${existing.product.stock})`
    );
  }

  await prisma.cartItem.update({
    where: { id: existing.id },
    data: { quantity },
  });

  return getCart(userId);
};

export const removeCartItem = async (userId: string, productId: string) => {
  const deleted = await prisma.cartItem.deleteMany({
    where: { userId, productId },
  });

  if (deleted.count === 0) {
    throw new ApiError(404, 'Cart item not found');
  }

  return getCart(userId);
};

export const clearCart = async (userId: string) => {
  await prisma.cartItem.deleteMany({ where: { userId } });
};
