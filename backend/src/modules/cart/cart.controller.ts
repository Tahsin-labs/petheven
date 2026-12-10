import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as cartService from './cart.service.js';

export const getCart = catchAsync(async (req: Request, res: Response) => {
  const cart = await cartService.getCart(req.user!.id);
  return sendResponse(res, 200, {
    message: 'Cart fetched successfully',
    data: cart,
  });
});

export const addItem = catchAsync(async (req: Request, res: Response) => {
  const cart = await cartService.addCartItem(
    req.user!.id,
    req.body.productId,
    req.body.quantity
  );
  return sendResponse(res, 200, {
    message: 'Item added to cart',
    data: cart,
  });
});

export const updateItem = catchAsync(async (req: Request, res: Response) => {
  const cart = await cartService.updateCartItem(
    req.user!.id,
    req.params.productId as string,
    req.body.quantity
  );
  return sendResponse(res, 200, {
    message: 'Cart item updated',
    data: cart,
  });
});

export const removeItem = catchAsync(async (req: Request, res: Response) => {
  const cart = await cartService.removeCartItem(
    req.user!.id,
    req.params.productId as string
  );
  return sendResponse(res, 200, {
    message: 'Cart item removed',
    data: cart,
  });
});

export const clearCart = catchAsync(async (req: Request, res: Response) => {
  await cartService.clearCart(req.user!.id);
  return sendResponse(res, 200, {
    message: 'Cart cleared',
  });
});
