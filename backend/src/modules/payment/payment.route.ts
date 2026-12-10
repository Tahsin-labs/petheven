import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import * as paymentController from './payment.controller.js';

const router = Router();

router.post('/success', paymentController.paymentSuccess);
router.post('/fail', paymentController.paymentFail);
router.post('/cancel', paymentController.paymentCancel);
router.post('/ipn', paymentController.paymentIpn);

router.get(
  '/:tranId',
  auth,
  authorize('USER'),
  paymentController.getPaymentStatus
);

export default router;
