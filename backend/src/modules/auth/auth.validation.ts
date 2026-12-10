import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().email('Invalid email').toLowerCase(),
    password: passwordSchema,
    phone: z.string().trim().min(6).max(20).optional(),
    address: z.string().trim().min(3).max(255).optional(),
    role: z.enum(['USER', 'PROVIDER']).default('USER'),
    businessName: z.string().trim().min(2).max(120).optional(),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().email('Invalid email').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
};

export const refreshSchema = {
  body: z
    .object({
      refreshToken: z.string().min(1).optional(),
    })
    .optional(),
};

export const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
  }),
};
