import { api, unwrap, unwrapPaginated } from '@/lib/api';
import { Product } from '@/types';

export const productService = {
  listPublic: async (params?: Record<string, string | number | undefined>) =>
    unwrapPaginated(await api.get('/products', { params })),

  getPublicById: async (id: string) =>
    unwrap<Product>(await api.get(`/products/${id}`)),

  listProvider: async (params?: Record<string, string | number | boolean | undefined>) =>
    unwrapPaginated<Product[]>(await api.get('/provider/products', { params })),

  createProvider: async (fd: FormData) =>
    unwrap<Product>(
      await api.post('/provider/products', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    ),

  updateProvider: async (id: string, fd: FormData) =>
    unwrap<Product>(
      await api.patch(`/provider/products/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    ),

  deleteProvider: async (id: string) => api.delete(`/provider/products/${id}`),
};
