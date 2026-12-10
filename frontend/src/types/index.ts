export type Role = 'USER' | 'PROVIDER' | 'ADMIN';

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'ON_THE_WAY'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiFieldError {
  path: string;
  message: string;
}

export interface ApiErrorPayload {
  success: false;
  message: string;
  errors?: ApiFieldError[];
}

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errors?: ApiFieldError[];

  constructor(statusCode: number, message: string, errors?: ApiFieldError[]) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  address?: string | null;
  businessName?: string | null;
  avatarUrl?: string | null;
  isBlocked: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  user: Pick<User, 'id' | 'name' | 'email' | 'role'>;
  accessToken: string;
  refreshToken: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface ProductImage {
  url: string;
  publicId: string;
}

export interface Product {
  id: string;
  providerId: string;
  categoryId: string;
  title: string;
  description: string;
  price: string;
  stock: number;
  images: ProductImage[];
  isActive: boolean;
  avgRating: string | number;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
  category?: { id: string; name: string };
  provider?: {
    id: string;
    name: string;
    businessName?: string | null;
    avgRating?: number;
    ratingCount?: number;
  };
}

export interface CartItem {
  productId: string;
  title: string;
  image: string | null;
  unitPrice: string;
  quantity: number;
  stock: number;
  lineTotal: string;
}

export interface Cart {
  items: CartItem[];
  totalItems: number;
  subtotal: string;
}

export interface OrderProgressStep {
  key: 'CONFIRMED' | 'ON_THE_WAY' | 'DELIVERED';
  label: string;
  completed: boolean;
  at: string | null;
}

export interface OrderProgress {
  steps: OrderProgressStep[];
  currentStep: number;
  percent: number;
}

export interface OrderItem {
  id?: string;
  productId?: string;
  title: string;
  image: string | null;
  unitPrice: string;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  paymentId: string;
  userId: string;
  providerId: string;
  status: OrderStatus;
  subtotal: string;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  confirmedAt: string | null;
  onTheWayAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  provider?: { id: string; name: string; businessName?: string | null };
  user?: { id: string; name: string; email: string; phone?: string | null };
  items: OrderItem[];
  payment?: { tranId: string; status: PaymentStatus; paidAt?: string | null };
  progress?: OrderProgress | null;
}

export interface Payment {
  id: string;
  tranId: string;
  totalAmount: string;
  currency: string;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt: string;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: OrderStatus;
    subtotal: string;
    providerId: string;
  }>;
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: {
    name: string;
    avatarUrl: string | null;
  };
}
