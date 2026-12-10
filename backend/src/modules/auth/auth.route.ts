import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authRateLimiter } from '../../middlewares/rateLimiter.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import * as authController from './auth.controller.js';
import {
  changePasswordSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
} from './auth.validation.js';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  validateRequest(registerSchema),
  authController.register
);
router.post(
  '/login',
  authRateLimiter,
  validateRequest(loginSchema),
  authController.login
);
router.post(
  '/refresh',
  authRateLimiter,
  validateRequest(refreshSchema),
  authController.refresh
);
router.post('/logout', auth, authController.logout);
router.patch(
  '/change-password',
  auth,
  validateRequest(changePasswordSchema),
  authController.changePassword
);

export default router;
