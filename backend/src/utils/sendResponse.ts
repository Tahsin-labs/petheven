import { Response } from 'express';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponsePayload<T> {
  success: boolean;
  message: string;
  data?: T;
  meta?: PaginationMeta;
}

export const sendResponse = <T>(
  res: Response,
  statusCode: number,
  payload: Omit<ApiResponsePayload<T>, 'success'>
): Response => {
  return res.status(statusCode).json({
    success: true,
    message: payload.message,
    ...(payload.data !== undefined ? { data: payload.data } : {}),
    ...(payload.meta !== undefined ? { meta: payload.meta } : {}),
  });
};
