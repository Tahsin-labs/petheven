# PetHaven Backend Progress

## 5.1 Health
- [x] `GET /health`

## 5.2 Auth
- [x] `POST /auth/register`
- [x] `POST /auth/login`
- [x] `POST /auth/refresh`
- [x] `POST /auth/logout`
- [x] `PATCH /auth/change-password`

## 5.3 Profile
- [x] `GET /users/me`
- [x] `PATCH /users/me`
- [x] `PATCH /users/me/avatar`

## 5.4 Categories
- [x] `GET /categories`
- [x] `POST /categories`
- [x] `PATCH /categories/:id`
- [x] `DELETE /categories/:id`

## 5.5 Products (public)
- [x] `GET /products`
- [x] `GET /products/:id`
- [x] `GET /products/:id/reviews`
- [x] `POST /products/:id/reviews`

## 5.6 Provider — products
- [x] `POST /provider/products`
- [x] `GET /provider/products`
- [x] `PATCH /provider/products/:id`
- [x] `DELETE /provider/products/:id`

## 5.7 Provider — orders & dashboard
- [x] `GET /provider/orders`
- [x] `GET /provider/orders/:id`
- [x] `PATCH /provider/orders/:id/status`
- [x] `PATCH /provider/orders/:id/cancel`
- [x] `GET /provider/dashboard`

## 5.8 Cart
- [x] `GET /cart`
- [x] `POST /cart/items`
- [x] `PATCH /cart/items/:productId`
- [x] `DELETE /cart/items/:productId`
- [x] `DELETE /cart`

## 5.9 Checkout & payment
- [x] `POST /checkout`
- [x] `POST /payments/success`
- [x] `POST /payments/fail`
- [x] `POST /payments/cancel`
- [x] `POST /payments/ipn`
- [x] `GET /payments/:tranId`

## 5.10 My orders
- [x] `GET /orders`
- [x] `GET /orders/:id`
- [x] `PATCH /orders/:id/receive`
- [x] `PATCH /orders/:id/cancel`

## 5.11 Admin
- [x] `GET /admin/dashboard`
- [x] `GET /admin/users`
- [x] `GET /admin/users/:id`
- [x] `PATCH /admin/users/:id/status`
- [x] `GET /admin/providers`
- [x] `GET /admin/providers/:providerId`
- [x] `GET /admin/providers/:providerId/products`
- [x] `GET /admin/orders`
