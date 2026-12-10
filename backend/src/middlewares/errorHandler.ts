import { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

interface PrismaKnownErrorLike {
  code: string;
  meta?: {
    target?: string[] | string;
  };
}

const isPrismaKnownError = (err: unknown): err is PrismaKnownErrorLike => {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code?: unknown }).code === 'string' &&
    (err as { code: string }).code.startsWith('P')
  );
};

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: unknown = undefined;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (isPrismaKnownError(err)) {
    if (err.code === 'P2002') {
      statusCode = 409;
      const target = Array.isArray(err.meta?.target)
        ? err.meta.target.join(', ')
        : err.meta?.target;
      message = target
        ? `Duplicate value for unique field(s): ${target}`
        : 'Resource already exists';
    } else if (err.code === 'P2025') {
      statusCode = 404;
      message = 'Requested resource was not found';
    } else if (err.code === 'P2003') {
      statusCode = 400;
      message = 'Invalid reference to related resource';
    } else {
      statusCode = 400;
      message = 'Database operation failed';
    }
  } else if (err instanceof MulterError) {
    statusCode = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the allowed size limit'
        : err.message;
  } else if (err instanceof Error) {
    if (err.name === 'JsonWebTokenError') {
      statusCode = 401;
      message = 'Invalid authentication token';
    } else if (err.name === 'TokenExpiredError') {
      statusCode = 401;
      message = 'Authentication token has expired';
    } else {
      message = err.message || message;
    }
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors !== undefined ? { errors } : {}),
    ...(env.NODE_ENV !== 'production' && err instanceof Error
      ? { stack: err.stack }
      : {}),
  });
};
