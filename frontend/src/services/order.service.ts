import { api, unwrap, unwrapPaginated } from '@/lib/api';
import { Order } from '@/types';

export const orderService = {
  listMy: async (params?: Record<string, string | number | undefined>) =>
    unwrapPaginated<Order[]>(await api.get('/orders', { params })),

  getMyById: async (id: string) => unwrap<Order>(await api.get(`/orders/${id}`)),

  receiveMy: async (id: string) =>
    unwrap<Order>(await api.patch(`/orders/${id}/receive`)),

  cancelMy: async (id: string) =>
    unwrap<Order>(await api.patch(`/orders/${id}/cancel`)),

  listProvider: async (params?: Record<string, string | number | undefined>) =>
    unwrapPaginated<Order[]>(await api.get('/provider/orders', { params })),

  getProviderById: async (id: string) =>
    unwrap<Order>(await api.get(`/provider/orders/${id}`)),

  shipProvider: async (id: string) =>
    unwrap<Order>(
      await api.patch(`/provider/orders/${id}/status`, { status: 'ON_THE_WAY' })
    ),

  cancelProvider: async (id: string) =>
    unwrap<Order>(await api.patch(`/provider/orders/${id}/cancel`)),
};
