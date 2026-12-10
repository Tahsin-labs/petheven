import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import * as cartController from './cart.controller.js';
import {
  addCartItemSchema,
  cartProductParamSchema,
  updateCartItemSchema,
} from './cart.validation.js';

const router = Router();

router.use(auth, authorize('USER'));

router.get('/', cartController.getCart);
router.post(
  '/items',
  validateRequest(addCartItemSchema),
  cartController.addItem
);
router.patch(
  '/items/:productId',
  validateRequest(updateCartItemSchema),
  cartController.updateItem
);
router.delete(
  '/items/:productId',
  validateRequest(cartProductParamSchema),
  cartController.removeItem
);
router.delete('/', cartController.clearCart);

export default router;
