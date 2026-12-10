import { api, unwrap } from '@/lib/api';
import { Payment } from '@/types';

export const checkoutService = {
  checkout: async (body: {
    shippingName: string;
    shippingPhone: string;
    shippingAddress: string;
    shippingCity: string;
  }) =>
    unwrap<{
      paymentId: string;
      tranId: string;
      totalAmount: string;
      gatewayUrl: string;
      orders: Array<{
        id: string;
        orderNumber: string;
        providerId: string;
        subtotal: string;
      }>;
    }>(await api.post('/checkout', body)),

  getPaymentStatus: async (tranId: string) =>
    unwrap<Payment>(await api.get(`/payments/${tranId}`)),
};
