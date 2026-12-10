import { z } from 'zod';

export const createCategorySchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Category name is required').max(60),
  }),
};

export const updateCategorySchema = {
  params: z.object({
    id: z.string().uuid('Invalid category ID'),
  }),
  body: z.object({
    name: z.string().trim().min(2, 'Category name is required').max(60),
  }),
};

export const categoryIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid category ID'),
  }),
};
