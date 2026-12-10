import { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as paymentService from './payment.service.js';

export const paymentSuccess = catchAsync(
  async (req: Request, res: Response) => {
    const tranId = String(req.body?.tran_id || req.query?.tran_id || '');
    const valId = String(req.body?.val_id || req.query?.val_id || '');

    await paymentService.confirmPaymentSuccess(tranId, valId);
    return res.redirect(
      302,
      `${env.FRONTEND_URL}/payment/success?tranId=${encodeURIComponent(tranId)}`
    );
  }
);

export const paymentFail = catchAsync(async (req: Request, res: Response) => {
  const tranId = String(req.body?.tran_id || req.query?.tran_id || '');
  await paymentService.handlePaymentFailureOrCancel(tranId, 'FAILED');
  return res.redirect(
    302,
    `${env.FRONTEND_URL}/payment/fail?tranId=${encodeURIComponent(tranId)}`
  );
});

export const paymentCancel = catchAsync(
  async (req: Request, res: Response) => {
    const tranId = String(req.body?.tran_id || req.query?.tran_id || '');
    await paymentService.handlePaymentFailureOrCancel(tranId, 'CANCELLED');
    return res.redirect(
      302,
      `${env.FRONTEND_URL}/payment/cancel?tranId=${encodeURIComponent(tranId)}`
    );
  }
);

export const paymentIpn = catchAsync(async (req: Request, res: Response) => {
  const tranId = String(req.body?.tran_id || '');
  const valId = String(req.body?.val_id || '');
  const status = String(req.body?.status || '');

  if (status === 'VALID' || status === 'VALIDATED') {
    await paymentService.confirmPaymentSuccess(tranId, valId);
  } else if (status === 'FAILED') {
    await paymentService.handlePaymentFailureOrCancel(tranId, 'FAILED');
  } else if (status === 'CANCELLED') {
    await paymentService.handlePaymentFailureOrCancel(tranId, 'CANCELLED');
  }

  return sendResponse(res, 200, {
    message: 'IPN processed',
  });
});

export const getPaymentStatus = catchAsync(
  async (req: Request, res: Response) => {
    const payment = await paymentService.getPaymentByTranId(
      req.user!.id,
      req.params.tranId as string
    );
    return sendResponse(res, 200, {
      message: 'Payment fetched successfully',
      data: payment,
    });
  }
);
