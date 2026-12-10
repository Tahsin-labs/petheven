# PetHaven — Backend API Documentation

Stack: Node.js + Express · TypeScript · PostgreSQL (Neon) + Prisma 7 · JWT (access + refresh) · SSLCommerz · Cloudinary

---

## 1. Conventions

- **Base URL (local):** `http://localhost:5000/api/v1` (Postman variable `{{baseUrl}}`)
- **Auth header (protected routes):** `Authorization: Bearer <accessToken>`
- **Success envelope:**
  ```json
  { "success": true, "message": "Products fetched successfully", "data": {}, "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }
  ```
  (`meta` is only present on paginated lists.)
- **Error envelope:**
  ```json
  { "success": false, "message": "Validation failed", "errors": [{ "path": "email", "message": "Invalid email" }] }
  ```
- **HTTP Status Codes:** `400` validation/bad request · `401` missing/invalid/expired token · `403` forbidden/blocked · `404` not found · `409` conflict/invalid transition · `500` server error (no stack in production) · `502` payment gateway error.
- **Pagination:** `page` (default `1`), `limit` (default `10`, max `50`).
- **Roles:** `USER`, `PROVIDER`, `ADMIN`. Public registration allows `USER` or `PROVIDER` only.

---

## 2. Business Rules

### Order Status Flow
`PENDING_PAYMENT` —(payment success)→ `CONFIRMED` —(provider)→ `ON_THE_WAY` —(user receive)→ `DELIVERED`
- `PENDING_PAYMENT` —(payment fail/cancel or 30m cleanup)→ `CANCELLED` (stock restored)
- `CONFIRMED` —(user or provider cancel)→ `CANCELLED` (stock restored)
- Invalid status transitions return `409`.

### Checkout & Payment
- Checkout creates **one `Payment`** and **one `Order` per provider** in a single Prisma transaction, reserving stock via conditional `updateMany`.
- Cart is cleared only after `PAID` confirmation.

### Ratings & Ownership
- Only users with a `DELIVERED` order containing the product can post 1 review (`1–5`).
- Providers only access/edit their own products and orders (`404` otherwise). Users only access their own cart, orders, and payments (`404` otherwise).

---

## 3. Data Model (Summary)
Models: `User`, `RefreshToken`, `Category`, `Product`, `CartItem`, `Payment`, `Order`, `OrderItem`, `Review`.
Enums: `Role` (`USER`, `PROVIDER`, `ADMIN`), `OrderStatus` (`PENDING_PAYMENT`, `CONFIRMED`, `ON_THE_WAY`, `DELIVERED`, `CANCELLED`), `PaymentStatus` (`PENDING`, `PAID`, `FAILED`, `CANCELLED`). Money fields use `Decimal(10, 2)`.

---

## 4. Environment Variables (`backend/.env` — NEVER commit)
`NODE_ENV`, `PORT`, `BACKEND_URL`, `FRONTEND_URL`, `DATABASE_URL`, `DIRECT_URL`, `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SSL_STORE_ID`, `SSL_STORE_PASSWORD`, `SSL_IS_LIVE`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

---

## 5. Endpoints

### 5.1 Health
- **`GET /health`** (Public) → `200`
  - Response: `{ "success": true, "message": "PetHaven API is healthy", "data": { "status": "ok", "timestamp": "..." } }`

### 5.2 Auth (`/auth`)
- **`POST /auth/register`** (Public, rate-limited) → `201`
  - Body: `{ name, email, password (min 8, 1 letter + 1 number), phone?, address?, role? ("USER"|"PROVIDER"), businessName? }`
  - Errors: `400`, `409` (email exists)
- **`POST /auth/login`** (Public, rate-limited) → `200`
  - Body: `{ email, password }`
  - Response: `{ "success": true, "message": "Logged in successfully", "data": { "user": { "id", "name", "email", "role" }, "accessToken", "refreshToken" } }` (also sets `refreshToken` httpOnly cookie)
  - Errors: `400`, `401`, `403` (blocked)
- **`POST /auth/refresh`** (Public, rate-limited) → `200`
  - Body `{ refreshToken? }` or cookie `refreshToken`. Rotates token; reusing a revoked token revokes all tokens for that user (`401`).
- **`POST /auth/logout`** (Authenticated) → `200`
  - Body `{ refreshToken? }` or cookie. Revokes token and clears cookie.
- **`PATCH /auth/change-password`** (Authenticated) → `200`
  - Body: `{ currentPassword, newPassword }`. Revokes all refresh tokens. Errors: `400`, `401`.

### 5.3 Profile (`/users`)
- **`GET /users/me`** (Authenticated) → `200` (own profile without `passwordHash`)
- **`PATCH /users/me`** (Authenticated) → `200` — Body: `{ name?, phone?, address?, businessName? }`
- **`PATCH /users/me/avatar`** (Authenticated) → `200` — `multipart/form-data` field `avatar` (jpg/png/webp, ≤ 2 MB). Errors: `400`.

### 5.4 Categories (`/categories`)
- **`GET /categories`** (Public) → `200`
- **`POST /categories`** (ADMIN) → `201` — Body: `{ name }`. Errors: `400`, `401`, `403`, `409`.
- **`PATCH /categories/:id`** (ADMIN) → `200` — Body: `{ name }`. Errors: `400`, `404`, `409`.
- **`DELETE /categories/:id`** (ADMIN) → `200` — Errors: `404`, `409` (products exist).

### 5.5 Products & Reviews (`/products`)
- **`GET /products`** (Public) → `200` — Query: `search`, `categoryId`, `providerId`, `minPrice`, `maxPrice`, `sortBy` (`createdAt`|`price`|`avgRating`), `order` (`asc`|`desc`), `page`, `limit`.
- **`GET /products/:id`** (Public) → `200` — Returns product with `category`, `provider` (`avgRating`, `ratingCount`), and product `avgRating`/`ratingCount`. Errors: `404`.
- **`GET /products/:id/reviews`** (Public) → `200` — Paginated reviews.
- **`POST /products/:id/reviews`** (USER) → `201` — Body: `{ rating (1-5), comment? }`. Errors: `403` (no delivered order), `404`, `409` (already reviewed).

### 5.6 Provider Products (`/provider/products`)
- **`POST /provider/products`** (PROVIDER) → `201` — `multipart/form-data`: `title`, `description`, `price`, `stock`, `categoryId`, `images` (1–5 files, ≤ 5 MB each).
- **`GET /provider/products`** (PROVIDER) → `200` — Query: `search`, `isActive`, `page`, `limit`.
- **`PATCH /provider/products/:id`** (PROVIDER) → `200` — `multipart/form-data`: optional fields + `removeImageIds` (JSON array string) + `images`. Errors: `400`, `404`.
- **`DELETE /provider/products/:id`** (PROVIDER) → `200` — Soft delete (`isActive=false`) & removes from carts. Errors: `404`.

### 5.7 Provider Orders & Dashboard (`/provider`)
- **`GET /provider/orders`** (PROVIDER) → `200` — Query: `status`, `page`, `limit` (excludes `PENDING_PAYMENT`).
- **`GET /provider/orders/:id`** (PROVIDER) → `200` — Order + items + shipping + payment. Errors: `404`.
- **`PATCH /provider/orders/:id/status`** (PROVIDER) → `200` — Body: `{ "status": "ON_THE_WAY" }` (`CONFIRMED → ON_THE_WAY`). Errors: `404`, `409`.
- **`PATCH /provider/orders/:id/cancel`** (PROVIDER) → `200` — `CONFIRMED` only, restores stock. Errors: `404`, `409`.
- **`GET /provider/dashboard`** (PROVIDER) → `200` — `{ totalProducts, totalOrders, ordersByStatus, completedOrders, cancelledOrders, revenue, avgRating, ratingCount }`.

### 5.8 Cart (`/cart`, USER)
- **`GET /cart`** → `200` — `{ items, totalItems, subtotal }`
- **`POST /cart/items`** → `200` — `{ productId, quantity }`. Errors: `400` (exceeds stock), `404`.
- **`PATCH /cart/items/:productId`** → `200` — `{ quantity }`. Errors: `400`, `404`.
- **`DELETE /cart/items/:productId`** → `200` — Errors: `404`.
- **`DELETE /cart`** → `200`

### 5.9 Checkout & Payments (`/checkout`, `/payments`)
- **`POST /checkout`** (USER) → `201` — `{ shippingName, shippingPhone, shippingAddress, shippingCity }` → `{ paymentId, tranId, totalAmount, gatewayUrl, orders }`. Errors: `400`, `409`, `502`.
- **`POST /payments/success`** (Public, urlencoded) → `302` redirect to `${FRONTEND_URL}/payment/success?tranId=...`.
- **`POST /payments/fail`** (Public, urlencoded) → `302` redirect to `${FRONTEND_URL}/payment/fail?tranId=...`.
- **`POST /payments/cancel`** (Public, urlencoded) → `302` redirect to `${FRONTEND_URL}/payment/cancel?tranId=...`.
- **`POST /payments/ipn`** (Public, urlencoded) → `200`.
- **`GET /payments/:tranId`** (USER, owner only) → `200`. Errors: `404`.

### 5.10 My Orders (`/orders`, USER)
- **`GET /orders`** → `200` — Query: `status`, `page`, `limit`.
- **`GET /orders/:id`** → `200` — Includes `progress` (`steps`, `currentStep`, `percent`: 33/66/100, or `null` if `CANCELLED`). Errors: `404`.
- **`PATCH /orders/:id/receive`** → `200` (`ON_THE_WAY → DELIVERED`). Errors: `404`, `409`.
- **`PATCH /orders/:id/cancel`** → `200` (`CONFIRMED → CANCELLED`, restores stock). Errors: `404`, `409`.

### 5.11 Admin (`/admin`, ADMIN)
- **`GET /admin/dashboard`** → `200` — `{ totalUsers, totalProviders, totalProducts, ordersByStatus, totalRevenue }`
- **`GET /admin/users`** → `200` — Query: `role`, `search`, `isBlocked`, `page`, `limit`
- **`GET /admin/users/:id`** → `200` — Profile + role-specific `stats`
- **`PATCH /admin/users/:id/status`** → `200` — `{ isBlocked }`. Errors: `403` (cannot block ADMIN), `404`.
- **`GET /admin/providers`** → `200` — Query: `search`, `page`, `limit`
- **`GET /admin/providers/:providerId`** → `200` — Profile + stats
- **`GET /admin/providers/:providerId/products`** → `200` — Includes inactive products
- **`GET /admin/orders`** → `200` — Query: `status`, `providerId`, `userId`, `page`, `limit`
