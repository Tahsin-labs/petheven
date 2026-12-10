# PetHaven Frontend — Manual QA Checklist

## Public / Guest
- [ ] `/` loads hero, category chips, Latest Products, Top Rated, How It Works
- [ ] `/products` search, category filter, min/max price, sort, pagination work via URL params
- [ ] `/products/[id]` gallery thumbnails, stock badge, provider summary, reviews pagination
- [ ] Guest clicking "Add to Cart" redirects to `/login?next=/products/[id]`
- [ ] Light/Dark mode toggle works on all pages
- [ ] Responsive layout at 360px, 768px, 1280px

## Auth
- [ ] `/register` creates `USER` or `PROVIDER` (with optional `businessName`)
- [ ] `/login` redirects to role home (`/`, `/provider`, `/admin`) or `?next=`
- [ ] Page refresh preserves session via `httpOnly` refresh cookie
- [ ] Blocked user receives `403` message on login

## User (`USER`)
- [ ] `/cart` quantity stepper, remove item, clear cart (confirm dialog), live Navbar badge
- [ ] `/checkout` prefilled shipping form → SSLCommerz redirect (human browser test required for sandbox OTP)
- [ ] `/payment/success`, `/payment/fail`, `/payment/cancel` handle `tranId`
- [ ] `/dashboard/orders/[id]` progress bar (`33%` → `66%` → `100%`), receive, cancel, review
- [ ] `/dashboard/profile` edit profile, avatar upload (≤ 2 MB), change password

## Provider (`PROVIDER`)
- [ ] `/provider` dashboard stats & orders-by-status bars
- [ ] `/provider/products/new` & `[id]/edit` (1–5 images, `removeImageIds`)
- [ ] `/provider/orders/[id]` mark `ON_THE_WAY` & cancel (`CONFIRMED` only)

## Admin (`ADMIN`)
- [ ] `/admin` dashboard stats
- [ ] `/admin/users` search, filters, block/unblock switch, `/admin/users/[id]`
- [ ] `/admin/providers` & `/admin/providers/[providerId]` (Products incl. inactive + Orders tabs)
- [ ] `/admin/orders` & `/admin/categories` (CRUD + 409 on delete with products)
