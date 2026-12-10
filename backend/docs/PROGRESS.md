# PetHaven Backend Progress

## 5.1 Health
- [x] `GET /health`

## 5.2 Auth
- [ ] `POST /auth/register`
- [ ] `POST /auth/login`
- [ ] `POST /auth/refresh`
- [ ] `POST /auth/logout`
- [ ] `PATCH /auth/change-password`

## 5.3 Profile
- [ ] `GET /users/me`
- [ ] `PATCH /users/me`
- [ ] `PATCH /users/me/avatar`

## 5.4 Categories
- [ ] `GET /categories`
- [ ] `POST /categories`
- [ ] `PATCH /categories/:id`
- [ ] `DELETE /categories/:id`

## 5.5 Products (public)
- [ ] `GET /products`
- [ ] `GET /products/:id`
- [ ] `GET /products/:id/reviews`
- [ ] `POST /products/:id/reviews`

## 5.6 Provider — products
- [ ] `POST /provider/products`
- [ ] `GET /provider/products`
- [ ] `PATCH /provider/products/:id`
- [ ] `DELETE /provider/products/:id`

## 5.7 Provider — orders & dashboard
- [ ] `GET /provider/orders`
- [ ] `GET /provider/orders/:id`
- [ ] `PATCH /provider/orders/:id/status`
- [ ] `PATCH /provider/orders/:id/cancel`
- [ ] `GET /provider/dashboard`

## 5.8 Cart
- [ ] `GET /cart`
- [ ] `POST /cart/items`
- [ ] `PATCH /cart/items/:productId`
- [ ] `DELETE /cart/items/:productId`
- [ ] `DELETE /cart`

## 5.9 Checkout & payment
- [ ] `POST /checkout`
- [ ] `POST /payments/success`
- [ ] `POST /payments/fail`
- [ ] `POST /payments/cancel`
- [ ] `POST /payments/ipn`
- [ ] `GET /payments/:tranId`

## 5.10 My orders
- [ ] `GET /orders`
- [ ] `GET /orders/:id`
- [ ] `PATCH /orders/:id/receive`
- [ ] `PATCH /orders/:id/cancel`

## 5.11 Admin
- [ ] `GET /admin/dashboard`
- [ ] `GET /admin/users`
- [ ] `GET /admin/users/:id`
- [ ] `PATCH /admin/users/:id/status`
- [ ] `GET /admin/providers`
- [ ] `GET /admin/providers/:providerId`
- [ ] `GET /admin/providers/:providerId/products`
- [ ] `GET /admin/orders`
