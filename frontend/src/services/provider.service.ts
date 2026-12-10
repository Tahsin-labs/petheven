import { api, unwrap } from '@/lib/api';

export interface ProviderDashboardStats {
  totalProducts: number;
  totalOrders: number;
  ordersByStatus: Record<string, number>;
  completedOrders: number;
  cancelledOrders: number;
  revenue: string;
  avgRating: number;
  ratingCount: number;
}

export const providerService = {
  getDashboard: async () =>
    unwrap<ProviderDashboardStats>(await api.get('/provider/dashboard')),
};
