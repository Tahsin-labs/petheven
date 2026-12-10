import { Request, Response, Router } from 'express';
import adminRoutes from '../modules/admin/admin.route.js';
import authRoutes from '../modules/auth/auth.route.js';
import cartRoutes from '../modules/cart/cart.route.js';
import categoryRoutes from '../modules/category/category.route.js';
import checkoutRoutes from '../modules/checkout/checkout.route.js';
import orderRoutes from '../modules/order/order.route.js';
import providerOrderRoutes from '../modules/order/providerOrder.route.js';
import paymentRoutes from '../modules/payment/payment.route.js';
import productRoutes from '../modules/product/product.route.js';
import providerProductRoutes from '../modules/product/providerProduct.route.js';
import providerRoutes from '../modules/provider/provider.route.js';
import userRoutes from '../modules/user/user.route.js';
import { sendResponse } from '../utils/sendResponse.js';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  return sendResponse(res, 200, {
    message: 'PetHaven API is healthy',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/provider/products', providerProductRoutes);
router.use('/cart', cartRoutes);
router.use('/checkout', checkoutRoutes);
router.use('/payments', paymentRoutes);
router.use('/orders', orderRoutes);
router.use('/provider/orders', providerOrderRoutes);
router.use('/provider', providerRoutes);
router.use('/admin', adminRoutes);

export default router;
