import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as categoryService from './category.service.js';

export const getAll = catchAsync(async (_req: Request, res: Response) => {
  const categories = await categoryService.listCategories();
  return sendResponse(res, 200, {
    message: 'Categories fetched successfully',
    data: categories,
  });
});

export const create = catchAsync(async (req: Request, res: Response) => {
  const category = await categoryService.createCategory(req.body.name);
  return sendResponse(res, 201, {
    message: 'Category created successfully',
    data: category,
  });
});

export const update = catchAsync(async (req: Request, res: Response) => {
  const category = await categoryService.updateCategory(
    req.params.id as string,
    req.body.name
  );
  return sendResponse(res, 200, {
    message: 'Category updated successfully',
    data: category,
  });
});

export const remove = catchAsync(async (req: Request, res: Response) => {
  await categoryService.deleteCategory(req.params.id as string);
  return sendResponse(res, 200, {
    message: 'Category deleted successfully',
  });
});
