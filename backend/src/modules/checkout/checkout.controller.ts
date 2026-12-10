import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as checkoutService from './checkout.service.js';

export const createCheckout = catchAsync(
  async (req: Request, res: Response) => {
    const result = await checkoutService.checkout(req.user!.id, req.body);
    return sendResponse(res, 201, {
      message: 'Checkout initialized successfully',
      data: result,
    });
  }
);
