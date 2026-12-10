import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  BACKEND_URL: z.string().url().default('http://localhost:5000'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),

  DATABASE_URL: z.string().default(''),
  DIRECT_URL: z.string().default(''),

  JWT_ACCESS_SECRET: z.string().default(''),
  JWT_REFRESH_SECRET: z.string().default(''),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),

  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),

  SSL_STORE_ID: z.string().default(''),
  SSL_STORE_PASSWORD: z.string().default(''),
  SSL_IS_LIVE: z
    .string()
    .default('false')
    .transform((val) => val === 'true'),

  ADMIN_NAME: z.string().default('Admin'),
  ADMIN_EMAIL: z.string().email().default('admin@pethaven.com'),
  ADMIN_PASSWORD: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const invalidKeys = parsed.error.issues.map((issue) => issue.path.join('.'));
  console.error(
    `Invalid environment configuration for keys: ${invalidKeys.join(', ')}`
  );
  process.exit(1);
}

const requiredInProduction: Array<keyof typeof parsed.data> = [
  'DATABASE_URL',
  'DIRECT_URL',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'SSL_STORE_ID',
  'SSL_STORE_PASSWORD',
];

const missingKeys = requiredInProduction.filter(
  (key) => !String(parsed.data[key]).trim()
);

if (missingKeys.length > 0) {
  if (parsed.data.NODE_ENV === 'production') {
    console.error(
      `Missing required environment variables: ${missingKeys.join(', ')}`
    );
    process.exit(1);
  } else {
    console.warn(
      `[env] Unconfigured environment variables (fill in .env before using those features): ${missingKeys.join(', ')}`
    );
  }
}

export const env = parsed.data;
