import { api, unwrap } from '@/lib/api';
import { AuthTokens, LoginResponse, User } from '@/types';

export const authService = {
  register: async (body: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
    role: 'USER' | 'PROVIDER';
    businessName?: string;
  }) => unwrap<User>(await api.post('/auth/register', body)),

  login: async (body: { email: string; password: string }) =>
    unwrap<LoginResponse>(await api.post('/auth/login', body)),

  refresh: async () => unwrap<AuthTokens>(await api.post('/auth/refresh', {})),

  logout: async () => api.post('/auth/logout', {}),

  changePassword: async (body: {
    currentPassword: string;
    newPassword: string;
  }) => api.patch('/auth/change-password', body),

  getMe: async () => unwrap<User>(await api.get('/users/me')),
};
