import { OrderStatus } from '@prisma/client';
import { z } from 'zod';

export const orderIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid order ID'),
  }),
};

export const listOrdersQuerySchema = {
  query: z.object({
    status: z.nativeEnum(OrderStatus).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
};

export const providerUpdateOrderStatusSchema = {
  params: z.object({
    id: z.string().uuid('Invalid order ID'),
  }),
  body: z.object({
    status: z.literal('ON_THE_WAY'),
  }),
};
