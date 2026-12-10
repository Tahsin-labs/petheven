import { OrderStatus, Role } from '@prisma/client';
import { z } from 'zod';

export const userIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid user ID'),
  }),
};

export const providerIdParamSchema = {
  params: z.object({
    providerId: z.string().uuid('Invalid provider ID'),
  }),
};

export const listAdminUsersSchema = {
  query: z.object({
    role: z.nativeEnum(Role).optional(),
    search: z.string().trim().optional(),
    isBlocked: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
};

export const updateUserStatusSchema = {
  params: z.object({
    id: z.string().uuid('Invalid user ID'),
  }),
  body: z.object({
    isBlocked: z.boolean(),
  }),
};

export const listAdminProvidersSchema = {
  query: z.object({
    search: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
};

export const listProviderProductsAdminSchema = {
  params: z.object({
    providerId: z.string().uuid('Invalid provider ID'),
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
};

export const listAdminOrdersSchema = {
  query: z.object({
    status: z.nativeEnum(OrderStatus).optional(),
    providerId: z.string().uuid().optional(),
    userId: z.string().uuid().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
};
