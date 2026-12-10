import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as productService from './product.service.js';

export const getPublicProducts = catchAsync(
  async (req: Request, res: Response) => {
    const result = await productService.listPublicProducts(req.query as never);
    return sendResponse(res, 200, {
      message: 'Products fetched successfully',
      data: result.items,
      meta: result.meta,
    });
  }
);

export const getPublicProduct = catchAsync(
  async (req: Request, res: Response) => {
    const product = await productService.getPublicProductById(
      req.params.id as string
    );
    return sendResponse(res, 200, {
      message: 'Product fetched successfully',
      data: product,
    });
  }
);

export const createProduct = catchAsync(async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[]) || [];
  const product = await productService.createProviderProduct(
    req.user!.id,
    req.body,
    files
  );
  return sendResponse(res, 201, {
    message: 'Product created successfully',
    data: product,
  });
});

export const getProviderProducts = catchAsync(
  async (req: Request, res: Response) => {
    const result = await productService.listProviderProducts(
      req.user!.id,
      req.query as never
    );
    return sendResponse(res, 200, {
      message: 'Provider products fetched successfully',
      data: result.items,
      meta: result.meta,
    });
  }
);

export const updateProduct = catchAsync(async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[]) || [];
  const product = await productService.updateProviderProduct(
    req.user!.id,
    req.params.id as string,
    req.body,
    files
  );
  return sendResponse(res, 200, {
    message: 'Product updated successfully',
    data: product,
  });
});

export const deleteProduct = catchAsync(async (req: Request, res: Response) => {
  await productService.softDeleteProviderProduct(
    req.user!.id,
    req.params.id as string
  );
  return sendResponse(res, 200, {
    message: 'Product deleted successfully',
  });
});
