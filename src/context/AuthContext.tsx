import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { initializeSupabaseClient, type SupabaseClientConfig } from '../lib/supabase.ts';
import type { UserProfile } from '../types.ts';

interface AuthContextValue {
  supabase: SupabaseClient | null;
  supabaseConfig: SupabaseClientConfig | null;
  session: Session | null;
  token: string | null;
  user: UserProfile | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  recoveryMode: boolean;
  clearRecoveryMode: () => void;
  setUserProfile: (user: UserProfile) => void;
  refreshProfile: (accessToken?: string) => Promise<UserProfile | null>;
  clearSession: () => Promise<void>;
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  apiFetchBinary: (url: string) => Promise<ArrayBuffer>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseClientConfig | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const token = session?.access_token || null;

  const fetchProfileWithToken = useCallback(async (accessToken: string): Promise<UserProfile | null> => {
    const response = await fetch('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) {
      return null;
    }
    const data = await response.json();
    return (data?.user as UserProfile) || null;
  }, []);

  const refreshProfile = useCallback(
    async (explicitToken?: string): Promise<UserProfile | null> => {
      const activeToken = explicitToken || session?.access_token;
      if (!activeToken) return null;
      const profile = await fetchProfileWithToken(activeToken);
      if (profile) {
        setUser(profile);
      }
      return profile;
    },
    [session, fetchProfileWithToken]
  );

  useEffect(() => {
    let active = true;
    let subscription: { unsubscribe: () => void } | null = null;

    (async () => {
      try {
        const { client, config } = await initializeSupabaseClient();
        if (!active) return;

        setSupabase(client);
        setSupabaseConfig(config);

        if (!client) {
          setAuthLoading(false);
          return;
        }

        const { data } = await client.auth.getSession();
        if (!active) return;

        if (data.session) {
          setSession(data.session);
          const profile = await fetchProfileWithToken(data.session.access_token);
          if (active) setUser(profile);
        }

        const authListener = client.auth.onAuthStateChange(async (event, nextSession) => {
          if (!active) return;
          if (event === 'PASSWORD_RECOVERY') {
            setRecoveryMode(true);
          }
          setSession(nextSession);
          if (nextSession?.access_token) {
            const profile = await fetchProfileWithToken(nextSession.access_token);
            if (active) setUser(profile);
          } else {
            setUser(null);
          }
        });

        subscription = authListener.data.subscription;
      } catch (err) {
        console.error('Supabase auth initialization failed:', err);
      } finally {
        if (active) setAuthLoading(false);
      }
    })();

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [fetchProfileWithToken]);

  const setUserProfile = useCallback((updated: UserProfile) => {
    setUser(updated);
  }, []);

  const clearRecoveryMode = useCallback(() => {
    setRecoveryMode(false);
  }, []);

  const clearSession = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
  }, [supabase]);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, options: RequestInit = {}): Promise<T> => {
      const activeToken =
        (supabase ? (await supabase.auth.getSession()).data.session?.access_token : null) || token;

      const headers = new Headers(options.headers);
      if (activeToken) {
        headers.set('Authorization', `Bearer ${activeToken}`);
      }
      if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }

      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (response.status === 401 && activeToken) {
        setSession(null);
        setUser(null);
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof data?.error === 'string' ? data.error : 'Request failed. Please try again.');
      }
      return data as T;
    },
    [supabase, token]
  );

  const apiFetchBinary = useCallback(
    async (url: string): Promise<ArrayBuffer> => {
      const activeToken =
        (supabase ? (await supabase.auth.getSession()).data.session?.access_token : null) || token;

      const headers = new Headers();
      if (activeToken) {
        headers.set('Authorization', `Bearer ${activeToken}`);
      }
      const response = await fetch(url, { headers });
      if (response.status === 401 && activeToken) {
        setSession(null);
        setUser(null);
      }
      if (!response.ok) {
        throw new Error('Unable to load PDF document.');
      }
      return await response.arrayBuffer();
    },
    [supabase, token]
  );

  return (
    <AuthContext.Provider
      value={{
        supabase,
        supabaseConfig,
        session,
        token,
        user,
        isAuthenticated: Boolean(token && user),
        authLoading,
        recoveryMode,
        clearRecoveryMode,
        setUserProfile,
        refreshProfile,
        clearSession,
        apiFetch,
        apiFetchBinary,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
