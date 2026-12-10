import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import * as reviewController from '../review/review.controller.js';
import {
  createReviewSchema,
  listProductReviewsSchema,
} from '../review/review.validation.js';
import * as productController from './product.controller.js';
import {
  listPublicProductsSchema,
  productIdParamSchema,
} from './product.validation.js';

const router = Router();

router.get(
  '/',
  validateRequest(listPublicProductsSchema),
  productController.getPublicProducts
);
router.get(
  '/:id',
  validateRequest(productIdParamSchema),
  productController.getPublicProduct
);
router.get(
  '/:id/reviews',
  validateRequest(listProductReviewsSchema),
  reviewController.getProductReviews
);
router.post(
  '/:id/reviews',
  auth,
  authorize('USER'),
  validateRequest(createReviewSchema),
  reviewController.addProductReview
);

export default router;
