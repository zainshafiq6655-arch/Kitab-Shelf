import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseClientConfig {
  configured: boolean;
  serverConfigured: boolean;
  url: string | null;
  publishableKey: string | null;
}

let cachedClient: SupabaseClient | null = null;
let cachedConfig: SupabaseClientConfig | null = null;
let initPromise: Promise<{ client: SupabaseClient | null; config: SupabaseClientConfig }> | null = null;

export async function initializeSupabaseClient(): Promise<{
  client: SupabaseClient | null;
  config: SupabaseClientConfig;
}> {
  if (cachedConfig && (cachedClient || !cachedConfig.configured)) {
    return { client: cachedClient, config: cachedConfig };
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      const res = await fetch('/api/config/supabase');
      if (res.ok) {
        const data = (await res.json()) as SupabaseClientConfig;
        cachedConfig = data;
        if (data.configured && data.url && data.publishableKey) {
          cachedClient = createClient(data.url, data.publishableKey, {
            auth: {
              autoRefreshToken: true,
              persistSession: true,
              detectSessionInUrl: true,
            },
          });
          return { client: cachedClient, config: data };
        }
      }
    } catch {
      // Fallback for static Netlify builds if public env vars are provided
    }

    const fallbackUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
    const fallbackKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() || '';

    if (fallbackUrl && fallbackKey) {
      const config: SupabaseClientConfig = {
        configured: true,
        serverConfigured: true,
        url: fallbackUrl,
        publishableKey: fallbackKey,
      };
      cachedConfig = config;
      cachedClient = createClient(fallbackUrl, fallbackKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      });
      return { client: cachedClient, config };
    }

    const unconfigured: SupabaseClientConfig = {
      configured: false,
      serverConfigured: false,
      url: null,
      publishableKey: null,
    };
    cachedConfig = unconfigured;
    return { client: null, config: unconfigured };
  })();

  return initPromise;
}

export function getCachedSupabaseClient(): SupabaseClient | null {
  return cachedClient;
}
