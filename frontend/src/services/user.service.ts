import { api, unwrap } from '@/lib/api';
import { User } from '@/types';

export const userService = {
  getMe: async () => unwrap<User>(await api.get('/users/me')),

  updateMe: async (body: {
    name?: string;
    phone?: string;
    address?: string;
    businessName?: string;
  }) => unwrap<User>(await api.patch('/users/me', body)),

  updateAvatar: async (file: File) => {
    const fd = new FormData();
    fd.append('avatar', file);
    return unwrap<User>(
      await api.patch('/users/me/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
};
