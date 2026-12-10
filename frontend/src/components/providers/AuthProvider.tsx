'use client';

import { useEffect } from 'react';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const tokens = await authService.refresh();
        useAuthStore.getState().setAccessToken(tokens.accessToken);
        const me = await authService.getMe();
        if (active) {
          useAuthStore.getState().setAuth(me, tokens.accessToken);
        }
      } catch {
        if (active) {
          useAuthStore.getState().clearAuth();
        }
      } finally {
        if (active) {
          useAuthStore.getState().setBootstrapping(false);
        }
      }
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  return <>{children}</>;
}
