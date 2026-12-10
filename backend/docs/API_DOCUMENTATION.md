# E-Commerce Marketplace — Backend API Documentation

Stack: Node.js + Express · TypeScript · PostgreSQL (Neon) + Prisma · JWT (access + refresh) · SSLCommerz · Cloudinary

> This file is the **source of truth / contract** for the backend. Put it at `backend/docs/API_DOCUMENTATION.md`.
> After the backend is finished, re-verify every endpoint against the real code and update this file (see the "Final verification" prompt).

---

## 1. Conventions

**Base URL (local):** `http://localhost:5000/api/v1` → Postman variable `{{baseUrl}}`

**Auth header (protected routes):** `Authorization: Bearer <accessToken>`

**Success envelope**
```json
{ "success": true, "message": "Products fetched", "data": {}, "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }
```
`meta` only exists on paginated lists.

**Error envelope**
```json
{ "success": false, "message": "Validation failed", "errors": [{ "path": "email", "message": "Invalid email" }] }
```

| Status | Meaning |
|---|---|
| 400 | Validation error / bad request |
| 401 | Missing, invalid or expired token |
| 403 | Role not allowed / account blocked |
| 404 | Not found |
| 409 | Conflict (duplicate email, duplicate review, invalid status transition) |
| 500 | Server error (no stack trace in production) |

**Pagination query:** `page` (default 1), `limit` (default 10, max 50)

**Roles:** `USER`, `PROVIDER`, `ADMIN`. Public registration can create only `USER` or `PROVIDER`. The admin is created by the seed script from `.env`.

---

## 2. Business rules

### Order status flow
```
PENDING_PAYMENT ──(payment success)──▶ CONFIRMED ──(provider)──▶ ON_THE_WAY ──(user: received)──▶ DELIVERED
        │                                  │
        └─(payment fail/cancel)─▶ CANCELLED ◀─(user or provider cancel, only while CONFIRMED)
```
- Progress bar steps: **Order Confirmed → On the Way → Delivered**.
- "Delivered" is set by the **user** when they press "Received successfully".
- Admin "completed orders" = `DELIVERED`, "cancelled orders" = `CANCELLED`.
- Invalid transition → `409`.

### Checkout / payment
- Cart can contain products from several providers. Checkout creates **one `Payment`** (one SSLCommerz transaction) and **one `Order` per provider**.
- Prices are always read from the DB, never trusted from the client.
- Stock is **reserved (decremented) at checkout inside a DB transaction**; it is restored when the payment fails / is cancelled / the order is cancelled.
- Cart is cleared only after payment success.
- Payment success is confirmed by calling SSLCommerz **validation API** (`val_id`) and checking `tran_id`, amount and currency. Processing must be **idempotent** (success callback + IPN can both arrive).

### Rating
- A user can review a product only if they have a `DELIVERED` order containing it; one review per user per product.
- `product.avgRating` / `ratingCount` are kept up to date; provider rating = average of all reviews on that provider's products.

### Ownership
- Provider can only see / edit **own** products and orders. User can only see **own** cart, orders, payments.
- Blocked users (`isBlocked = true`) cannot log in (403) and their refresh tokens are revoked.

---

## 3. Data model (summary)

| Table | Main fields |
|---|---|
| User | id (uuid), name, email (unique), passwordHash, role, phone, address, businessName?, avatarUrl?, avatarPublicId?, isBlocked, createdAt, updatedAt |
| RefreshToken | id, userId, tokenHash, expiresAt, revokedAt?, createdAt |
| Category | id, name (unique), slug (unique) |
| Product | id, providerId, categoryId, title, description, price (Decimal), stock (Int), images (Json: `[{url, publicId}]`), isActive, avgRating, ratingCount, createdAt, updatedAt |
| CartItem | id, userId, productId, quantity — unique(userId, productId) |
| Payment | id, userId, tranId (unique), totalAmount, currency (BDT), status (`PENDING`/`PAID`/`FAILED`/`CANCELLED`), valId?, bankTranId?, cardType?, gatewayResponse (Json?), shipping fields, createdAt, paidAt? |
| Order | id, orderNumber (unique), paymentId, userId, providerId, status, subtotal, shippingName, shippingPhone, shippingAddress, shippingCity, confirmedAt?, onTheWayAt?, deliveredAt?, cancelledAt?, createdAt |
| OrderItem | id, orderId, productId, title (snapshot), image (snapshot), unitPrice (snapshot), quantity |
| Review | id, userId, productId, rating (1–5), comment?, createdAt — unique(userId, productId) |

Indexes: Product(providerId), Product(categoryId), Order(userId), Order(providerId, status), Payment(tranId).

---

## 4. Environment variables (`backend/.env` — NEVER commit)

```env
NODE_ENV=development
PORT=5000
BACKEND_URL=http://localhost:5000
FRONTEND_URL=http://localhost:3000

# Neon (pooled URL for the app, direct URL for migrations)
DATABASE_URL=
DIRECT_URL=

# JWT
JWT_ACCESS_SECRET=
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=10

# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# SSLCommerz (sandbox)
SSL_STORE_ID=
SSL_STORE_PASSWORD=
SSL_IS_LIVE=false

# Seeded admin
ADMIN_NAME=Super Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Admin@12345
```
Commit only `.env.example` (same keys, empty values). Generate JWT secrets with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`.

---

## 5. Endpoints

Legend: 🌐 public · 👤 USER · 🏪 PROVIDER · 🛡️ ADMIN · 🔐 any logged-in user

### 5.1 Health
| | |
|---|---|
| `GET /health` 🌐 | `{ "success": true, "message": "OK" }` |

### 5.2 Auth

**`POST /auth/register`** 🌐 → `201`
```json
{ "name": "Karim", "email": "user@example.com", "password": "User@12345", "phone": "01712345678", "address": "Chattogram", "role": "USER" }
```
- `role`: `USER` (default) or `PROVIDER`. For providers, optional `"businessName": "Rahim Store"`.
- Password: min 8 chars, at least 1 letter and 1 number.
- Errors: `400` validation, `409` email exists.
- Response `data`: user object (no password).

**`POST /auth/login`** 🌐 → `200`
```json
{ "email": "user@example.com", "password": "User@12345" }
```
Response `data`:
```json
{ "user": { "id": "uuid", "name": "Karim", "email": "user@example.com", "role": "USER" }, "accessToken": "<jwt>", "refreshToken": "<jwt>" }
```
Also sets `refreshToken` as an httpOnly cookie. Errors: `401` wrong credentials, `403` blocked.

**`POST /auth/refresh`** 🌐 — body `{ "refreshToken": "<jwt>" }` (or the cookie). Rotates: returns a **new** `accessToken` + `refreshToken`, old one is revoked. Reusing a revoked token → `401` and all tokens of that user are revoked.

**`POST /auth/logout`** 🔐 — body `{ "refreshToken": "<jwt>" }` (or cookie). Revokes it and clears the cookie.

**`PATCH /auth/change-password`** 🔐
```json
{ "currentPassword": "User@12345", "newPassword": "NewPass@12345" }
```
Revokes all refresh tokens of the user.

### 5.3 Profile
| Endpoint | Details |
|---|---|
| `GET /users/me` 🔐 | Own profile |
| `PATCH /users/me` 🔐 | JSON: any of `name`, `phone`, `address`, `businessName` |
| `PATCH /users/me/avatar` 🔐 | `multipart/form-data`, field `avatar` (jpg/png/webp, ≤ 2 MB). Uploads to Cloudinary, deletes the old one |

### 5.4 Categories
| Endpoint | Details |
|---|---|
| `GET /categories` 🌐 | All categories |
| `POST /categories` 🛡️ | `{ "name": "Electronics" }` → `201` (slug auto-generated, `409` duplicate) |
| `PATCH /categories/:id` 🛡️ | `{ "name": "Gadgets" }` |
| `DELETE /categories/:id` 🛡️ | `409` if products exist in it |

### 5.5 Products (public)

**`GET /products`** 🌐 — only `isActive` products.
Query: `search` (title/description), `categoryId`, `providerId`, `minPrice`, `maxPrice`, `sortBy` (`createdAt`|`price`|`avgRating`), `order` (`asc`|`desc`), `page`, `limit`.

**`GET /products/:id`** 🌐 — product details:
```json
{ "id": "uuid", "title": "Wireless Headphone", "description": "...", "price": "2500.00", "stock": 12,
  "images": [{ "url": "https://res.cloudinary.com/...", "publicId": "..." }],
  "category": { "id": "uuid", "name": "Electronics" },
  "provider": { "id": "uuid", "name": "Rahim", "businessName": "Rahim Store", "avgRating": 4.5, "ratingCount": 20 },
  "avgRating": 4.5, "ratingCount": 8 }
```

**`GET /products/:id/reviews`** 🌐 — paginated: `{ id, rating, comment, createdAt, user: { name, avatarUrl } }`

**`POST /products/:id/reviews`** 👤
```json
{ "rating": 5, "comment": "Great quality" }
```
`403` if the user has no delivered order with this product, `409` if already reviewed.

### 5.6 Provider — products
All 🏪. Provider must not be blocked.

**`POST /provider/products`** → `201` · `multipart/form-data`
| Field | Type | Notes |
|---|---|---|
| title | text | 3–120 chars |
| description | text | min 10 |
| price | text(number) | > 0 |
| stock | text(int) | ≥ 0 |
| categoryId | text(uuid) | must exist |
| images | file ×1–5 | jpg/png/webp, ≤ 5 MB each |

**`GET /provider/products`** — own products. Query: `search`, `isActive`, `page`, `limit`.

**`PATCH /provider/products/:id`** — `multipart/form-data`, all fields optional. Extra: `removeImageIds` (JSON array string of `publicId`s) and new `images` files. Max 5 images total after the update. `404` if not own product.

**`DELETE /provider/products/:id`** — soft delete (`isActive=false`), item disappears from public list and carts.

### 5.7 Provider — orders & dashboard
| Endpoint | Details |
|---|---|
| `GET /provider/orders` 🏪 | Orders of own products. Query `status`, `page`, `limit`. Excludes `PENDING_PAYMENT` |
| `GET /provider/orders/:id` 🏪 | Order + items + shipping info (customer name, phone, address) |
| `PATCH /provider/orders/:id/status` 🏪 | `{ "status": "ON_THE_WAY" }` — only `CONFIRMED → ON_THE_WAY`, else `409` |
| `PATCH /provider/orders/:id/cancel` 🏪 | Only while `CONFIRMED`. Restores stock |
| `GET /provider/dashboard` 🏪 | See below |

Dashboard `data`:
```json
{ "totalProducts": 12, "totalOrders": 40, "ordersByStatus": { "CONFIRMED": 3, "ON_THE_WAY": 2, "DELIVERED": 30, "CANCELLED": 5 },
  "completedOrders": 30, "cancelledOrders": 5, "revenue": "125000.00", "avgRating": 4.6, "ratingCount": 21 }
```

### 5.8 Cart 👤
| Endpoint | Body / Notes |
|---|---|
| `GET /cart` | `{ items: [{ productId, title, image, unitPrice, quantity, stock, lineTotal }], totalItems, subtotal }` |
| `POST /cart/items` | `{ "productId": "uuid", "quantity": 2 }` — adds or increases. `400` if quantity > stock, `404` if product inactive |
| `PATCH /cart/items/:productId` | `{ "quantity": 3 }` |
| `DELETE /cart/items/:productId` | Remove one item |
| `DELETE /cart` | Clear cart |

### 5.9 Checkout & payment (SSLCommerz)

**`POST /checkout`** 👤 → `201`
```json
{ "shippingName": "Karim", "shippingPhone": "01712345678", "shippingAddress": "House 5, Road 3, Agrabad", "shippingCity": "Chattogram" }
```
Steps: validate cart (not empty, stock) → transaction: reserve stock, create `Payment(PENDING)` + one `Order(PENDING_PAYMENT)` per provider + items → call SSLCommerz init → respond:
```json
{ "paymentId": "uuid", "tranId": "TXN_1733750000000_ab12", "totalAmount": "5300.00",
  "gatewayUrl": "https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?Q=PAY&SESSIONKEY=...",
  "orders": [{ "id": "uuid", "orderNumber": "ORD-000123", "providerId": "uuid", "subtotal": "2500.00" }] }
```
Open `gatewayUrl` **in a browser** to pay (Postman cannot complete the payment page).

**SSLCommerz callbacks** (called by SSLCommerz / the browser — public, `application/x-www-form-urlencoded`):
| Endpoint | Behaviour |
|---|---|
| `POST /payments/success` | Validate with `val_id` (+ tran_id/amount/currency check) → Payment `PAID`, orders `CONFIRMED` (`confirmedAt`), clear cart → `302` redirect to `${FRONTEND_URL}/payment/success?tranId=...` |
| `POST /payments/fail` | Payment `FAILED`, orders `CANCELLED`, stock restored → redirect `${FRONTEND_URL}/payment/fail?tranId=...` |
| `POST /payments/cancel` | Payment `CANCELLED`, same cleanup → redirect `${FRONTEND_URL}/payment/cancel?tranId=...` |
| `POST /payments/ipn` | Server-to-server notification, same validation, idempotent, responds `200` |

Local note: success/fail/cancel work on `localhost` (browser redirect). **IPN needs a public URL** (use ngrok/cloudflared and set `BACKEND_URL`) — optional for local testing.

**`GET /payments/:tranId`** 👤 — own payment: `{ tranId, status, totalAmount, paidAt, orders: [...] }`

### 5.10 My orders 👤
**`GET /orders`** — Query: `status`, `page`, `limit`. Default excludes `PENDING_PAYMENT`. Item shape: `{ id, orderNumber, status, subtotal, createdAt, provider: { id, name, businessName }, items: [{ title, image, quantity, unitPrice }] }`

**`GET /orders/:id`** — details + payment + shipping + **progress**:
```json
{ "id": "uuid", "orderNumber": "ORD-000123", "status": "ON_THE_WAY",
  "progress": {
    "steps": [
      { "key": "CONFIRMED",  "label": "Order Confirmed", "completed": true,  "at": "2026-12-09T10:00:00Z" },
      { "key": "ON_THE_WAY", "label": "On the Way",      "completed": true,  "at": "2026-12-10T08:30:00Z" },
      { "key": "DELIVERED",  "label": "Delivered",       "completed": false, "at": null }
    ],
    "currentStep": 2, "percent": 66 },
  "items": [], "payment": { "tranId": "...", "status": "PAID" } }
```
Percent: CONFIRMED 33 · ON_THE_WAY 66 · DELIVERED 100. For `CANCELLED`, `progress` is `null` and `cancelledAt` is returned.

| Endpoint | Details |
|---|---|
| `PATCH /orders/:id/receive` | `ON_THE_WAY → DELIVERED` (user confirms "received successfully"), sets `deliveredAt`. Else `409` |
| `PATCH /orders/:id/cancel` | Only while `CONFIRMED`. Restores stock. (Refund is handled manually — out of scope) |

### 5.11 Admin 🛡️
| Endpoint | Details |
|---|---|
| `GET /admin/dashboard` | `{ totalUsers, totalProviders, totalProducts, ordersByStatus, totalRevenue }` |
| `GET /admin/users` | Query `role`, `search` (name/email), `isBlocked`, `page`, `limit`. Profile info only (no password hash) |
| `GET /admin/users/:id` | Full profile (name, email, phone, address, role, avatar, isBlocked, createdAt) + stats: for USER `{ totalOrders, totalSpent }`; for PROVIDER the provider stats below |
| `PATCH /admin/users/:id/status` | `{ "isBlocked": true }` — cannot block an ADMIN |
| `GET /admin/providers` | Query `search`, `page`, `limit`. Each: `{ id, name, email, businessName, productCount, completedOrders, cancelledOrders, avgRating, ratingCount }` |
| `GET /admin/providers/:providerId` | Provider profile + `{ productCount, totalOrders, completedOrders, cancelledOrders, ordersByStatus, revenue, avgRating, ratingCount }` |
| `GET /admin/providers/:providerId/products` | All products of that provider (including inactive), paginated |
| `GET /admin/orders` | Query `status`, `providerId`, `userId`, `page`, `limit` |

---

## 6. Postman testing guide

1. Import `Ecommerce-Backend.postman_collection.json`.
2. Collection variable `baseUrl` = `http://localhost:5000/api/v1`.
3. Seed the admin: `npm run seed`.
4. Run in this order (login requests save tokens/ids automatically via test scripts):
   1. Health → **Auth**: Register Provider, Register User, **Login Admin / Login Provider / Login User**
   2. **Categories**: Create (admin) → saves `categoryId`
   3. **Provider Products**: Create Product (attach image files in the form-data) → saves `productId`
   4. **Public**: List products, Product details
   5. **Cart**: Add item → Get cart
   6. **Checkout**: Checkout → copy `gatewayUrl` from the Postman console/response → open in browser → pay with the SSLCommerz **sandbox** test card/OTP (see SSLCommerz sandbox docs)
   7. **Orders**: Payment status → My orders (saves `orderId`) → Order details (see `progress`)
   8. **Provider Orders**: List → Set ON_THE_WAY
   9. **Orders**: Order details (progress 66%) → **Receive** (progress 100%)
   10. **Reviews**: Add review
   11. **Admin**: dashboard, users, user details, providers, provider products, provider stats
5. Negative tests: USER token on `/provider/*` → 403 · no token → 401 · user A reading user B's order → 404 · invalid status jump → 409 · stock overflow → 400.
