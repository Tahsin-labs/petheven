import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as adminService from './admin.service.js';

export const getDashboard = catchAsync(async (_req: Request, res: Response) => {
  const data = await adminService.getAdminDashboard();
  return sendResponse(res, 200, {
    message: 'Admin dashboard fetched successfully',
    data,
  });
});

export const getUsers = catchAsync(async (req: Request, res: Response) => {
  const result = await adminService.listUsers(req.query as never);
  return sendResponse(res, 200, {
    message: 'Users fetched successfully',
    data: result.items,
    meta: result.meta,
  });
});

export const getUserById = catchAsync(async (req: Request, res: Response) => {
  const user = await adminService.getUserDetails(req.params.id as string);
  return sendResponse(res, 200, {
    message: 'User details fetched successfully',
    data: user,
  });
});

export const updateUserStatus = catchAsync(
  async (req: Request, res: Response) => {
    const user = await adminService.updateUserBlockStatus(
      req.params.id as string,
      req.body.isBlocked
    );
    return sendResponse(res, 200, {
      message: 'User status updated successfully',
      data: user,
    });
  }
);

export const getProviders = catchAsync(async (req: Request, res: Response) => {
  const result = await adminService.listProviders(req.query as never);
  return sendResponse(res, 200, {
    message: 'Providers fetched successfully',
    data: result.items,
    meta: result.meta,
  });
});

export const getProviderById = catchAsync(
  async (req: Request, res: Response) => {
    const provider = await adminService.getProviderDetails(
      req.params.providerId as string
    );
    return sendResponse(res, 200, {
      message: 'Provider details fetched successfully',
      data: provider,
    });
  }
);

export const getProviderProducts = catchAsync(
  async (req: Request, res: Response) => {
    const result = await adminService.getProviderProductsAdmin(
      req.params.providerId as string,
      req.query as never
    );
    return sendResponse(res, 200, {
      message: 'Provider products fetched successfully',
      data: result.items,
      meta: result.meta,
    });
  }
);

export const getOrders = catchAsync(async (req: Request, res: Response) => {
  const result = await adminService.listAdminOrders(req.query as never);
  return sendResponse(res, 200, {
    message: 'Orders fetched successfully',
    data: result.items,
    meta: result.meta,
  });
});
