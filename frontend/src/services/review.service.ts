import { api, unwrap, unwrapPaginated } from '@/lib/api';
import { Review } from '@/types';

export const reviewService = {
  listByProduct: async (
    productId: string,
    params?: { page?: number; limit?: number }
  ) =>
    unwrapPaginated<Review[]>(
      await api.get(`/products/${productId}/reviews`, { params })
    ),

  create: async (
    productId: string,
    body: { rating: number; comment?: string }
  ) => unwrap<Review>(await api.post(`/products/${productId}/reviews`, body)),
};
