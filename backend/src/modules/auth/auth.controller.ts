import { CookieOptions, Request, Response } from 'express';
import { env } from '../../config/env.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { parseDurationToMs } from '../../utils/jwt.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as authService from './auth.service.js';

const getRefreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN),
  path: '/',
});

export const register = catchAsync(async (req: Request, res: Response) => {
  const user = await authService.registerUser(req.body);
  return sendResponse(res, 201, {
    message: 'User registered successfully',
    data: user,
  });
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.loginUser(req.body.email, req.body.password);
  res.cookie('refreshToken', result.refreshToken, getRefreshCookieOptions());

  return sendResponse(res, 200, {
    message: 'Logged in successfully',
    data: result,
  });
});

export const refresh = catchAsync(async (req: Request, res: Response) => {
  const rawToken =
    (req.body as { refreshToken?: string } | undefined)?.refreshToken ||
    (req.cookies?.refreshToken as string | undefined);

  const tokens = await authService.refreshUserToken(rawToken);
  res.cookie('refreshToken', tokens.refreshToken, getRefreshCookieOptions());

  return sendResponse(res, 200, {
    message: 'Token refreshed successfully',
    data: tokens,
  });
});

export const logout = catchAsync(async (req: Request, res: Response) => {
  const rawToken =
    (req.body as { refreshToken?: string } | undefined)?.refreshToken ||
    (req.cookies?.refreshToken as string | undefined);

  await authService.logoutUser(req.user!.id, rawToken);
  res.clearCookie('refreshToken', { path: '/' });

  return sendResponse(res, 200, {
    message: 'Logged out successfully',
  });
});

export const changePassword = catchAsync(
  async (req: Request, res: Response) => {
    await authService.changeUserPassword(
      req.user!.id,
      req.body.currentPassword,
      req.body.newPassword
    );
    res.clearCookie('refreshToken', { path: '/' });

    return sendResponse(res, 200, {
      message: 'Password changed successfully',
    });
  }
);
