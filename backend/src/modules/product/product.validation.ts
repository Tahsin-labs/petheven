import { z } from 'zod';

export const productIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid product ID'),
  }),
};

export const listPublicProductsSchema = {
  query: z.object({
    search: z.string().trim().optional(),
    categoryId: z.string().uuid().optional(),
    providerId: z.string().uuid().optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    sortBy: z.enum(['createdAt', 'price', 'avgRating']).default('createdAt'),
    order: z.enum(['asc', 'desc']).default('desc'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
};

export const listProviderProductsSchema = {
  query: z.object({
    search: z.string().trim().optional(),
    isActive: z
      .enum(['true', 'false'])
      .transform((val) => val === 'true')
      .optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
};

export const createProductSchema = {
  body: z.object({
    title: z.string().trim().min(3, 'Title must be 3-120 chars').max(120),
    description: z.string().trim().min(10, 'Description must be at least 10 chars'),
    price: z.coerce.number().positive('Price must be greater than 0'),
    stock: z.coerce.number().int().min(0, 'Stock must be >= 0'),
    categoryId: z.string().uuid('Valid categoryId is required'),
  }),
};

export const updateProductSchema = {
  params: z.object({
    id: z.string().uuid('Invalid product ID'),
  }),
  body: z.object({
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().min(10).optional(),
    price: z.coerce.number().positive().optional(),
    stock: z.coerce.number().int().min(0).optional(),
    categoryId: z.string().uuid().optional(),
    isActive: z
      .union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')])
      .optional(),
    removeImageIds: z.string().optional(),
  }),
};
