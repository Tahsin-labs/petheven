import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as providerService from './provider.service.js';

export const getDashboard = catchAsync(async (req: Request, res: Response) => {
  const stats = await providerService.getProviderStats(req.user!.id);
  return sendResponse(res, 200, {
    message: 'Provider dashboard fetched successfully',
    data: stats,
  });
});
