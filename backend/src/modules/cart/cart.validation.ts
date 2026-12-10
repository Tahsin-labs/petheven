import { z } from 'zod';

export const addCartItemSchema = {
  body: z.object({
    productId: z.string().uuid('Invalid productId'),
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  }),
};

export const updateCartItemSchema = {
  params: z.object({
    productId: z.string().uuid('Invalid productId'),
  }),
  body: z.object({
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  }),
};

export const cartProductParamSchema = {
  params: z.object({
    productId: z.string().uuid('Invalid productId'),
  }),
};
