import { api, unwrap } from '@/lib/api';
import { Cart } from '@/types';

export const cartService = {
  get: async () => unwrap<Cart>(await api.get('/cart')),

  addItem: async (productId: string, quantity: number) =>
    unwrap<Cart>(await api.post('/cart/items', { productId, quantity })),

  updateItem: async (productId: string, quantity: number) =>
    unwrap<Cart>(await api.patch(`/cart/items/${productId}`, { quantity })),

  removeItem: async (productId: string) =>
    unwrap<Cart>(await api.delete(`/cart/items/${productId}`)),

  clear: async () => api.delete('/cart'),
};
