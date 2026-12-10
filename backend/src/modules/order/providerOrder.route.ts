import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import * as orderController from './order.controller.js';
import {
  listOrdersQuerySchema,
  orderIdParamSchema,
  providerUpdateOrderStatusSchema,
} from './order.validation.js';

const router = Router();

router.use(auth, authorize('PROVIDER'));

router.get(
  '/',
  validateRequest(listOrdersQuerySchema),
  orderController.getProviderOrders
);
router.get(
  '/:id',
  validateRequest(orderIdParamSchema),
  orderController.getProviderOrderDetails
);
router.patch(
  '/:id/status',
  validateRequest(providerUpdateOrderStatusSchema),
  orderController.updateProviderOrderStatus
);
router.patch(
  '/:id/cancel',
  validateRequest(orderIdParamSchema),
  orderController.cancelProviderOrder
);

export default router;
