import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, tokenStore } from './api';
import type { Session } from './types';

type AuthCtx = {
  session: Session | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<Session>;
  signup: (input: { email: string; password: string; name?: string; username?: string }) => Promise<Session>;
  logout: () => void;
  refresh: () => Promise<void>;
  applySession: (session: Session) => void;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) {
      setSession(null);
      setLoading(false);
      return;
    }
    try {
      const next = await api<Session>('/auth/me');
      setSession(next);
    } catch {
      tokenStore.clear();
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const applySession = useCallback((next: Session) => {
    setSession(next);
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const next = await api<Session>('/auth/login', { body: { identifier, password } });
    if ((next as any).token) tokenStore.set((next as any).token);
    setSession(next);
    return next;
  }, []);

  const signup = useCallback(async (input: { email: string; password: string; name?: string; username?: string }) => {
    const next = await api<Session>('/auth/signup', { body: input });
    if ((next as any).token) tokenStore.set((next as any).token);
    setSession(next);
    return next;
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setSession(null);
  }, []);

  const value = useMemo<AuthCtx>(
    () => ({ session, loading, login, signup, logout, refresh, applySession }),
    [session, loading, login, signup, logout, refresh, applySession],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
