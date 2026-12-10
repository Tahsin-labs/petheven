import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import * as categoryController from './category.controller.js';
import {
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from './category.validation.js';

const router = Router();

router.get('/', categoryController.getAll);
router.post(
  '/',
  auth,
  authorize('ADMIN'),
  validateRequest(createCategorySchema),
  categoryController.create
);
router.patch(
  '/:id',
  auth,
  authorize('ADMIN'),
  validateRequest(updateCategorySchema),
  categoryController.update
);
router.delete(
  '/:id',
  auth,
  authorize('ADMIN'),
  validateRequest(categoryIdParamSchema),
  categoryController.remove
);

export default router;
