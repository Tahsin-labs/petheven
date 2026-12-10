import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

export interface JwtPayload {
  sub: string;
  role: 'USER' | 'PROVIDER' | 'ADMIN';
}

export const signAccessToken = (payload: JwtPayload): string => {
  if (!env.JWT_ACCESS_SECRET) {
    throw new ApiError(500, 'JWT_ACCESS_SECRET is not configured');
  }
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options);
};

export const signRefreshToken = (payload: JwtPayload): string => {
  if (!env.JWT_REFRESH_SECRET) {
    throw new ApiError(500, 'JWT_REFRESH_SECRET is not configured');
  }
  const options: SignOptions = {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, options);
};

export const verifyAccessToken = (token: string): JwtPayload => {
  if (!env.JWT_ACCESS_SECRET) {
    throw new ApiError(500, 'JWT_ACCESS_SECRET is not configured');
  }
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
};

export const verifyRefreshToken = (token: string): JwtPayload => {
  if (!env.JWT_REFRESH_SECRET) {
    throw new ApiError(500, 'JWT_REFRESH_SECRET is not configured');
  }
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;
};

export const parseDurationToMs = (duration: string): number => {
  const match = /^(\d+)([smhd])$/.exec(duration.trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
};
