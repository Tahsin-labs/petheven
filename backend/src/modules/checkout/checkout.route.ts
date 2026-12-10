import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import * as checkoutController from './checkout.controller.js';
import { checkoutSchema } from './checkout.validation.js';

const router = Router();

router.post(
  '/',
  auth,
  authorize('USER'),
  validateRequest(checkoutSchema),
  checkoutController.createCheckout
);

export default router;
