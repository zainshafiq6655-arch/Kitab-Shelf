import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export function getSupabaseEnv() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const publishableKey = (process.env.SUPABASE_PUBLISHABLE_KEY || '').trim();
  const secretKey = (process.env.SUPABASE_SECRET_KEY || '').trim();

  return {
    url,
    publishableKey,
    secretKey,
    hasPublicConfig: Boolean(url && publishableKey),
    hasServerConfig: Boolean(url && publishableKey && secretKey),
  };
}

let cachedAdminClient: SupabaseClient | null = null;
let cachedAdminSignature = '';

export function getSupabaseAdmin(): SupabaseClient {
  const { url, secretKey } = getSupabaseEnv();
  if (!url || !secretKey) {
    throw new Error('Supabase server credentials (SUPABASE_URL, SUPABASE_SECRET_KEY) are not configured.');
  }

  const sig = `${url}|${secretKey}`;
  if (!cachedAdminClient || cachedAdminSignature !== sig) {
    cachedAdminClient = createClient(url, secretKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    cachedAdminSignature = sig;
  }

  return cachedAdminClient;
}

export function createUserSupabaseClient(accessToken: string): SupabaseClient {
  const { url, publishableKey } = getSupabaseEnv();
  if (!url || !publishableKey) {
    throw new Error('Supabase client credentials (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) are not configured.');
  }

  return createClient(url, publishableKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function createAnonSupabaseClient(): SupabaseClient {
  const { url, publishableKey } = getSupabaseEnv();
  if (!url || !publishableKey) {
    throw new Error('Supabase client credentials (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) are not configured.');
  }

  return createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
