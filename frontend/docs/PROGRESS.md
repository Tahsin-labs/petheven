# PetHaven Frontend Progress

## Foundation
- [x] Secret safety (`.gitignore`, `.env.example`, `.env.local` git-ignored)
- [x] Next.js + Tailwind + shadcn/ui + TanStack Query + Zustand + Axios
- [x] Same-origin `/api/v1` proxy & Cloudinary `remotePatterns`
- [x] `lib/api.ts` (single-flight refresh, envelope unwrap, `ApiError`)
- [x] `AuthProvider`, `useAuth`, `RoleGuard`
- [x] Layout (`Navbar`, `Footer`, `AppProviders`, `loading.tsx`, `error.tsx`, `not-found.tsx`)
- [x] Common components (`PageHeader`, `EmptyState`, `ErrorState`, `LoadingSkeleton`, `PaginationBar`, `ConfirmDialog`, `PriceText`, `StatusBadge`, `Rating`, `ImageUploader`)

## Auth & Profile
- [x] `/login`
- [x] `/register`
- [x] `/profile` (edit profile, avatar upload, change password)

## Public Storefront
- [x] `/` (Home)
- [x] `/products` (search, category/price filters, sort, pagination)
- [x] `/products/[id]` (details, provider summary, reviews)
- [x] `/categories`

## User
- [x] `/cart`
- [x] `/checkout`
- [x] `/payment/success`, `/payment/fail`, `/payment/cancel`
- [x] `/orders` & `/orders/[id]` (progress bar, receive, cancel, review)

## Provider
- [x] `/provider` (dashboard)
- [x] `/provider/products` (create, edit, images, soft delete)
- [x] `/provider/orders` & `/provider/orders/[id]` (ship `ON_THE_WAY`, cancel)

## Admin
- [x] `/admin` (dashboard)
- [x] `/admin/categories`
- [x] `/admin/users` & `/admin/users/[id]` (block/unblock)
- [x] `/admin/providers` & `/admin/providers/[providerId]` (products & stats)
- [x] `/admin/orders`
