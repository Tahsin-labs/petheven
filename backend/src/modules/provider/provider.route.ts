import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import * as providerController from './provider.controller.js';

const router = Router();

router.get(
  '/dashboard',
  auth,
  authorize('PROVIDER'),
  providerController.getDashboard
);

export default router;
