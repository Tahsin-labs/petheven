import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import * as adminController from './admin.controller.js';
import {
  listAdminOrdersSchema,
  listAdminProvidersSchema,
  listAdminUsersSchema,
  listProviderProductsAdminSchema,
  providerIdParamSchema,
  updateUserStatusSchema,
  userIdParamSchema,
} from './admin.validation.js';

const router = Router();

router.use(auth, authorize('ADMIN'));

router.get('/dashboard', adminController.getDashboard);
router.get(
  '/users',
  validateRequest(listAdminUsersSchema),
  adminController.getUsers
);
router.get(
  '/users/:id',
  validateRequest(userIdParamSchema),
  adminController.getUserById
);
router.patch(
  '/users/:id/status',
  validateRequest(updateUserStatusSchema),
  adminController.updateUserStatus
);
router.get(
  '/providers',
  validateRequest(listAdminProvidersSchema),
  adminController.getProviders
);
router.get(
  '/providers/:providerId',
  validateRequest(providerIdParamSchema),
  adminController.getProviderById
);
router.get(
  '/providers/:providerId/products',
  validateRequest(listProviderProductsAdminSchema),
  adminController.getProviderProducts
);
router.get(
  '/orders',
  validateRequest(listAdminOrdersSchema),
  adminController.getOrders
);

export default router;
