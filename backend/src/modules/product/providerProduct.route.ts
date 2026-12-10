import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { uploadProductImages } from '../../middlewares/upload.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import * as productController from './product.controller.js';
import {
  createProductSchema,
  listProviderProductsSchema,
  productIdParamSchema,
  updateProductSchema,
} from './product.validation.js';

const router = Router();

router.use(auth, authorize('PROVIDER'));

router.post(
  '/',
  uploadProductImages,
  validateRequest(createProductSchema),
  productController.createProduct
);
router.get(
  '/',
  validateRequest(listProviderProductsSchema),
  productController.getProviderProducts
);
router.patch(
  '/:id',
  uploadProductImages,
  validateRequest(updateProductSchema),
  productController.updateProduct
);
router.delete(
  '/:id',
  validateRequest(productIdParamSchema),
  productController.deleteProduct
);

export default router;
