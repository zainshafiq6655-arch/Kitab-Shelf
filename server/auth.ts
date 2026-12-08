import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { NextFunction, Request, Response } from 'express';
import { createUserSupabaseClient, getSupabaseAdmin, getSupabaseEnv } from './supabase.ts';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: 'reader' | 'admin';
  interests: string[];
  preferredLanguage: string;
  bio: string;
  createdAt: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  accessToken?: string;
  userClient?: SupabaseClient;
}

export function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return null;
}

export async function loadAuthUserProfile(userId: string, fallbackEmail: string, fallbackName: string): Promise<AuthUser> {
  const admin = getSupabaseAdmin();

  let { data: profile, error: profileErr } = await admin
    .from('profiles')
    .select('id, email, full_name, role, preferred_language, bio, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (profileErr) {
    throw new Error(`Unable to read profile from Supabase: ${profileErr.message}`);
  }

  if (!profile) {
    const { data: inserted, error: insertErr } = await admin
      .from('profiles')
      .upsert(
        {
          id: userId,
          email: fallbackEmail,
          full_name: fallbackName || fallbackEmail.split('@')[0] || 'Reader',
          role: 'reader',
        },
        { onConflict: 'id' }
      )
      .select('id, email, full_name, role, preferred_language, bio, created_at')
      .single();

    if (insertErr) {
      throw new Error(`Unable to initialize user profile: ${insertErr.message}`);
    }
    profile = inserted;
  }

  const { data: interestRows, error: intErr } = await admin
    .from('user_interests')
    .select('category')
    .eq('user_id', userId);

  if (intErr) {
    throw new Error(`Unable to read user interests: ${intErr.message}`);
  }

  const interests = (interestRows || []).map((row) => String(row.category));

  return {
    id: String(profile.id),
    email: String(profile.email || fallbackEmail),
    fullName: String(profile.full_name || fallbackName || 'Reader'),
    role: profile.role === 'admin' ? 'admin' : 'reader',
    interests,
    preferredLanguage: String(profile.preferred_language || 'English'),
    bio: String(profile.bio || ''),
    createdAt: String(profile.created_at || new Date().toISOString()),
  };
}

export async function authenticateRequest(req: Request): Promise<{
  user: AuthUser;
  accessToken: string;
  userClient: SupabaseClient;
} | null> {
  const { hasServerConfig } = getSupabaseEnv();
  if (!hasServerConfig) return null;

  const token = extractBearerToken(req);
  if (!token) return null;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) {
    return null;
  }

  const metaName =
    typeof data.user.user_metadata?.full_name === 'string' ? data.user.user_metadata.full_name : '';

  const user = await loadAuthUserProfile(data.user.id, data.user.email || '', metaName);
  const userClient = createUserSupabaseClient(token);

  return { user, accessToken: token, userClient };
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { hasServerConfig } = getSupabaseEnv();
    if (!hasServerConfig) {
      res.status(503).json({
        error: 'Supabase environment secrets (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY) are not configured.',
      });
      return;
    }

    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }

    const authResult = await authenticateRequest(req);
    if (!authResult) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }

    req.user = authResult.user;
    req.accessToken = authResult.accessToken;
    req.userClient = authResult.userClient;
    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to verify authentication session.',
    });
  }
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
}
