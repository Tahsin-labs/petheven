import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as reviewService from './review.service.js';

export const getProductReviews = catchAsync(
  async (req: Request, res: Response) => {
    const result = await reviewService.listProductReviews(
      req.params.id as string,
      req.query as never
    );
    return sendResponse(res, 200, {
      message: 'Reviews fetched successfully',
      data: result.items,
      meta: result.meta,
    });
  }
);

export const addProductReview = catchAsync(
  async (req: Request, res: Response) => {
    const review = await reviewService.createProductReview(
      req.user!.id,
      req.params.id as string,
      req.body
    );
    return sendResponse(res, 201, {
      message: 'Review added successfully',
      data: review,
    });
  }
);
