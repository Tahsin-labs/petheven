import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import * as orderController from './order.controller.js';
import {
  listOrdersQuerySchema,
  orderIdParamSchema,
} from './order.validation.js';

const router = Router();

router.use(auth, authorize('USER'));

router.get(
  '/',
  validateRequest(listOrdersQuerySchema),
  orderController.getMyOrders
);
router.get(
  '/:id',
  validateRequest(orderIdParamSchema),
  orderController.getMyOrderDetails
);
router.patch(
  '/:id/receive',
  validateRequest(orderIdParamSchema),
  orderController.receiveOrder
);
router.patch(
  '/:id/cancel',
  validateRequest(orderIdParamSchema),
  orderController.cancelMyOrder
);

export default router;
