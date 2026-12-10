import { z } from 'zod';

export const checkoutSchema = {
  body: z.object({
    shippingName: z.string().trim().min(2, 'Shipping name is required').max(100),
    shippingPhone: z.string().trim().min(6, 'Shipping phone is required').max(20),
    shippingAddress: z
      .string()
      .trim()
      .min(5, 'Shipping address is required')
      .max(255),
    shippingCity: z.string().trim().min(2, 'Shipping city is required').max(80),
  }),
};
