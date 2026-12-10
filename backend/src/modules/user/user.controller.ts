import { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as userService from './user.service.js';

export const getMe = catchAsync(async (req: Request, res: Response) => {
  const user = await userService.getMyProfile(req.user!.id);
  return sendResponse(res, 200, {
    message: 'Profile fetched successfully',
    data: user,
  });
});

export const updateMe = catchAsync(async (req: Request, res: Response) => {
  const user = await userService.updateMyProfile(req.user!.id, req.body);
  return sendResponse(res, 200, {
    message: 'Profile updated successfully',
    data: user,
  });
});

export const updateAvatar = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new ApiError(400, 'Avatar image file is required');
  }

  const user = await userService.updateMyAvatar(req.user!.id, req.file.buffer);
  return sendResponse(res, 200, {
    message: 'Avatar updated successfully',
    data: user,
  });
});
