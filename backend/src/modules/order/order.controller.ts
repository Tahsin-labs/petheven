import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as orderService from './order.service.js';

export const getMyOrders = catchAsync(async (req: Request, res: Response) => {
  const result = await orderService.listUserOrders(
    req.user!.id,
    req.query as never
  );
  return sendResponse(res, 200, {
    message: 'Orders fetched successfully',
    data: result.items,
    meta: result.meta,
  });
});

export const getMyOrderDetails = catchAsync(
  async (req: Request, res: Response) => {
    const order = await orderService.getUserOrderDetails(
      req.user!.id,
      req.params.id as string
    );
    return sendResponse(res, 200, {
      message: 'Order fetched successfully',
      data: order,
    });
  }
);

export const receiveOrder = catchAsync(async (req: Request, res: Response) => {
  const order = await orderService.receiveUserOrder(
    req.user!.id,
    req.params.id as string
  );
  return sendResponse(res, 200, {
    message: 'Order marked as delivered',
    data: order,
  });
});

export const cancelMyOrder = catchAsync(async (req: Request, res: Response) => {
  const order = await orderService.cancelUserOrder(
    req.user!.id,
    req.params.id as string
  );
  return sendResponse(res, 200, {
    message: 'Order cancelled successfully',
    data: order,
  });
});

export const getProviderOrders = catchAsync(
  async (req: Request, res: Response) => {
    const result = await orderService.listProviderOrders(
      req.user!.id,
      req.query as never
    );
    return sendResponse(res, 200, {
      message: 'Provider orders fetched successfully',
      data: result.items,
      meta: result.meta,
    });
  }
);

export const getProviderOrderDetails = catchAsync(
  async (req: Request, res: Response) => {
    const order = await orderService.getProviderOrderDetails(
      req.user!.id,
      req.params.id as string
    );
    return sendResponse(res, 200, {
      message: 'Provider order fetched successfully',
      data: order,
    });
  }
);

export const updateProviderOrderStatus = catchAsync(
  async (req: Request, res: Response) => {
    const order = await orderService.updateProviderOrderStatus(
      req.user!.id,
      req.params.id as string,
      req.body.status
    );
    return sendResponse(res, 200, {
      message: 'Order status updated',
      data: order,
    });
  }
);

export const cancelProviderOrder = catchAsync(
  async (req: Request, res: Response) => {
    const order = await orderService.cancelProviderOrder(
      req.user!.id,
      req.params.id as string
    );
    return sendResponse(res, 200, {
      message: 'Order cancelled successfully',
      data: order,
    });
  }
);
