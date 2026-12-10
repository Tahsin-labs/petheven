import { z } from 'zod';

export const updateProfileSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().min(6).max(20).optional(),
    address: z.string().trim().min(3).max(255).optional(),
    businessName: z.string().trim().min(2).max(120).optional(),
  }),
};
