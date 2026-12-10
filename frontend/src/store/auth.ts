import { create } from 'zustand';
import { Role, User } from '@/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isBootstrapping: boolean;
  setAuth: (user: User, accessToken: string) => void;
  setAccessToken: (accessToken: string) => void;
  setUser: (user: User) => void;
  setBootstrapping: (loading: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isBootstrapping: true,
  setAuth: (user, accessToken) => set({ user, accessToken }),
  setAccessToken: (accessToken) => set({ accessToken }),
  setUser: (user) => set({ user }),
  setBootstrapping: (isBootstrapping) => set({ isBootstrapping }),
  clearAuth: () => set({ user: null, accessToken: null }),
}));

export const getRoleHomePath = (role?: Role): string => {
  if (role === 'ADMIN') return '/admin';
  if (role === 'PROVIDER') return '/provider';
  return '/';
};
