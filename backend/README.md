# PetHaven Backend

Node.js + Express + TypeScript + PostgreSQL (Neon) + Prisma REST API for the PetHaven e-commerce marketplace.

## Warning
**Never commit `.env` to Git.** Only `.env.example` should be committed.

## Prerequisites
- Node.js 20+
- PostgreSQL database on [Neon](https://neon.tech/)
- [Cloudinary](https://cloudinary.com/) account (for product & avatar images)
- [SSLCommerz Sandbox](https://developer.sslcommerz.com/) account (for payments)

## Installation
```bash
cd backend
npm install
```

## Environment Setup
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in the values in `.env`:
   - `DATABASE_URL`: Neon pooled connection string
   - `DIRECT_URL`: Neon direct connection string (used for Prisma migrations)
   - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`: strong random secrets
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `SSL_STORE_ID`, `SSL_STORE_PASSWORD`, `SSL_IS_LIVE=false`
   - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`

## Scripts
- `npm run dev` — Start development server with `tsx watch`
- `npm run build` — Compile TypeScript to `dist/`
- `npm start` — Run compiled production server
- `npm run prisma:generate` — Generate Prisma Client
- `npm run prisma:migrate` — Run database migrations
- `npm run prisma:studio` — Open Prisma Studio
- `npm run seed` — Seed initial admin user and default categories

## Folder Structure
```text
backend/
├── docs/               # API documentation & progress tracker
├── prisma/             # Prisma schema, migrations, and seed
└── src/
    ├── config/         # Environment validation
    ├── lib/            # Prisma client singleton
    ├── middlewares/    # Auth, role, validation, upload, error & 404 handlers
    ├── modules/        # Feature modules (auth, user, category, product, cart, checkout, payment, order, review, provider, admin)
    ├── routes/         # Central API v1 router
    ├── utils/          # Shared helpers (ApiError, catchAsync, sendResponse, etc.)
    ├── app.ts          # Express app setup
    └── server.ts       # Server startup & graceful shutdown
```

## Deployment Notes
1. Set all environment variables from `.env.example` on your hosting platform.
2. Set `NODE_ENV=production`, `SSL_IS_LIVE=true` (when using live SSLCommerz), and set `BACKEND_URL` and `FRONTEND_URL` to your real deployed URLs so SSLCommerz callbacks (`success_url`, `fail_url`, `cancel_url`, `ipn_url`) and CORS work properly.
3. Run database migrations on deploy:
   ```bash
   npx prisma migrate deploy
   ```
4. Build and start:
   ```bash
   npm run build
   npm start
   ```
