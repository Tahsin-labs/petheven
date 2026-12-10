import { api, unwrap, unwrapPaginated } from '@/lib/api';
import { Order, Product, User } from '@/types';

export const adminService = {
  getDashboard: async () =>
    unwrap<{
      totalUsers: number;
      totalProviders: number;
      totalProducts: number;
      ordersByStatus: Record<string, number>;
      totalRevenue: string;
    }>(await api.get('/admin/dashboard')),

  listUsers: async (params?: Record<string, string | number | boolean | undefined>) =>
    unwrapPaginated<User[]>(await api.get('/admin/users', { params })),

  getUserById: async (id: string) =>
    unwrap<User & { stats: Record<string, unknown> }>(
      await api.get(`/admin/users/${id}`)
    ),

  updateUserStatus: async (id: string, isBlocked: boolean) =>
    unwrap<User>(await api.patch(`/admin/users/${id}/status`, { isBlocked })),

  listProviders: async (params?: Record<string, string | number | undefined>) =>
    unwrapPaginated(await api.get('/admin/providers', { params })),

  getProviderById: async (providerId: string) =>
    unwrap(await api.get(`/admin/providers/${providerId}`)),

  getProviderProducts: async (
    providerId: string,
    params?: { page?: number; limit?: number }
  ) =>
    unwrapPaginated<Product[]>(
      await api.get(`/admin/providers/${providerId}/products`, { params })
    ),

  listOrders: async (params?: Record<string, string | number | undefined>) =>
    unwrapPaginated<Order[]>(await api.get('/admin/orders', { params })),
};
