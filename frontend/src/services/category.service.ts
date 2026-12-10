import { api, unwrap } from '@/lib/api';
import { Category } from '@/types';

export const categoryService = {
  list: async () => unwrap<Category[]>(await api.get('/categories')),

  create: async (name: string) =>
    unwrap<Category>(await api.post('/categories', { name })),

  update: async (id: string, name: string) =>
    unwrap<Category>(await api.patch(`/categories/${id}`, { name })),

  remove: async (id: string) => api.delete(`/categories/${id}`),
};
