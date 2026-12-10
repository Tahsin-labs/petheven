import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth';
import {
  ApiError,
  ApiErrorPayload,
  ApiSuccessEnvelope,
  AuthTokens,
  PaginationMeta,
} from '@/types';

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string> | null = null;

const performRefresh = async (): Promise<string> => {
  const res = await axios.post<ApiSuccessEnvelope<AuthTokens>>(
    '/api/v1/auth/refresh',
    {},
    { withCredentials: true }
  );
  const newToken = res.data.data.accessToken;
  useAuthStore.getState().setAccessToken(newToken);
  return newToken;
};

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorPayload>) => {
    const original = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    if (
      status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/login')
    ) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = performRefresh().finally(() => {
            refreshPromise = null;
          });
        }
        const newToken = await refreshPromise;
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        useAuthStore.getState().clearAuth();
        if (typeof window !== 'undefined') {
          const next = encodeURIComponent(
            window.location.pathname + window.location.search
          );
          if (!window.location.pathname.startsWith('/login')) {
            window.location.href = `/login?next=${next}`;
          }
        }
      }
    }

    const payload = error.response?.data;
    throw new ApiError(
      status || 500,
      payload?.message || error.message || 'Something went wrong',
      payload?.errors
    );
  }
);

export const unwrap = <T>(res: { data: ApiSuccessEnvelope<T> }): T =>
  res.data.data;

export const unwrapPaginated = <T>(res: {
  data: ApiSuccessEnvelope<T>;
}): { data: T; meta: PaginationMeta } => ({
  data: res.data.data,
  meta: res.data.meta ?? { page: 1, limit: 10, total: 0, totalPages: 1 },
});
