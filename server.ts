import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { PDFDocument } from 'pdf-lib';
import { createServer as createViteServer } from 'vite';
import {
  authenticateRequest,
  loadAuthUserProfile,
  requireAdmin,
  requireAuth,
  safeCompareStrings,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { INITIAL_CATALOG_BOOKS } from './server/catalogData.ts';
import { getOrGenerateBookPdf, resolveSafeUploadPath, type BookChapter } from './server/pdfService.ts';
import {
  createAnonSupabaseClient,
  getSupabaseAdmin,
  getSupabaseEnv,
} from './server/supabase.ts';

const ALLOWED_CATEGORIES = [
  'Programming',
  'Science',
  'History',
  'Textbooks',
  'Reference Books',
  'Stories',
  'Self Help',
  'Other Categories',
];

const ALLOWED_STATUSES = ['saved', 'reading', 'finished'];

interface SupabaseBookRow {
  id: string;
  title: string;
  author: string;
  subject: string;
  category: string;
  description: string;
  book_type: string;
  publication_year: number;
  language: string;
  pages: number;
  cover_image: string;
  keywords: string;
  popularity_score: number;
  pdf_filename: string | null;
  chapters_json: BookChapter[] | string;
  created_by: string | null;
  created_at: string;
}

function parseChapters(raw: BookChapter[] | string | null | undefined): BookChapter[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapBookRow(row: SupabaseBookRow) {
  const chapters = parseChapters(row.chapters_json);
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    subject: row.subject,
    category: row.category,
    description: row.description,
    bookType: row.book_type,
    publicationYear: row.publication_year,
    language: row.language,
    pages: row.pages,
    coverImage: row.cover_image,
    keywords: row.keywords,
    popularityScore: row.popularity_score,
    hasUploadedPdf: Boolean(row.pdf_filename),
    chaptersCount: chapters.length,
    createdAt: row.created_at,
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeSearchToken(input: string): string {
  return input.replace(/[,%()]/g, ' ').trim();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

function validatePdfBuffer(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

let seededBooksVerified = false;
async function ensureBooksSeeded(): Promise<void> {
  if (seededBooksVerified) return;
  const { hasServerConfig } = getSupabaseEnv();
  if (!hasServerConfig) return;

  const admin = getSupabaseAdmin();
  const { count, error } = await admin.from('books').select('id', { count: 'exact' }).limit(1);
  if (error) {
    throw new Error(`Supabase books check failed: ${error.message || error.code || 'Unknown database error'}`);
  }

  if (!count || count === 0) {
    const baseTime = new Date('2026-01-15T10:00:00.000Z').getTime();
    const rows = INITIAL_CATALOG_BOOKS.map((book, idx) => ({
      ...book,
      pdf_filename: null,
      created_by: null,
      created_at: new Date(baseTime + idx * 86400000).toISOString(),
    }));
    const { error: insertErr } = await admin.from('books').upsert(rows, {
      onConflict: 'id',
      ignoreDuplicates: true,
    });
    if (insertErr) {
      throw new Error(`Supabase catalog seed failed: ${insertErr.message}`);
    }
  }
  seededBooksVerified = true;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '2mb' }));

  // ==========================================
  // PUBLIC SUPABASE CLIENT CONFIG & HEALTH
  // ==========================================

  app.get('/api/config/supabase', (_req, res) => {
    const env = getSupabaseEnv();
    res.json({
      configured: env.hasPublicConfig,
      serverConfigured: env.hasServerConfig,
      url: env.hasPublicConfig ? env.url : null,
      publishableKey: env.hasPublicConfig ? env.publishableKey : null,
    });
  });

  app.get('/api/health/supabase', async (_req, res) => {
    const env = getSupabaseEnv();
    if (!env.hasServerConfig) {
      res.status(503).json({
        configured: false,
        connected: false,
        tablesReady: false,
        error: 'Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, and SUPABASE_SECRET_KEY in AI Studio Secrets.',
      });
      return;
    }

    try {
      const admin = getSupabaseAdmin();
      const authCheck = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
      if (authCheck.error) {
        res.status(503).json({
          configured: true,
          connected: false,
          tablesReady: false,
          error: `Supabase Auth admin check failed: ${authCheck.error.message}`,
        });
        return;
      }

      const [booksCheck, profilesCheck, readingCheck, searchCheck, interestsCheck] = await Promise.all([
        admin.from('books').select('id', { count: 'exact' }).limit(1),
        admin.from('profiles').select('id', { count: 'exact' }).limit(1),
        admin.from('reading_history').select('id', { count: 'exact' }).limit(1),
        admin.from('search_history').select('id', { count: 'exact' }).limit(1),
        admin.from('user_interests').select('id', { count: 'exact' }).limit(1),
      ]);

      const firstError =
        booksCheck.error ||
        profilesCheck.error ||
        readingCheck.error ||
        searchCheck.error ||
        interestsCheck.error;

      if (firstError) {
        res.status(503).json({
          configured: true,
          connected: true,
          tablesReady: false,
          error: `Connected to Supabase, but schema migration is pending: ${firstError.message || firstError.code || 'Tables not found'}`,
        });
        return;
      }

      await ensureBooksSeeded();
      const { count } = await admin.from('books').select('id', { count: 'exact' }).limit(1);

      res.json({
        configured: true,
        connected: true,
        tablesReady: true,
        bookCount: count ?? 0,
      });
    } catch (error) {
      console.error('Supabase health check error:', error);
      res.status(503).json({
        configured: true,
        connected: false,
        tablesReady: false,
        error: error instanceof Error ? error.message : 'Unable to reach Supabase.',
      });
    }
  });

  // ==========================================
  // AUTHENTICATION & PROFILE ROUTES
  // ==========================================

  app.get('/api/auth/admin/status', async (_req, res) => {
    const env = getSupabaseEnv();
    if (!env.hasServerConfig) {
      res.json({
        hasAdmin: false,
        envSecretConfigured: Boolean(process.env.ADMIN_ACCESS_SECRET && process.env.ADMIN_ACCESS_SECRET.trim()),
        supabaseConfigured: false,
      });
      return;
    }

    try {
      const admin = getSupabaseAdmin();
      const { count, error } = await admin
        .from('profiles')
        .select('id', { count: 'exact' })
        .eq('role', 'admin')
        .limit(1);

      if (error) {
        res.json({
          hasAdmin: false,
          envSecretConfigured: Boolean(process.env.ADMIN_ACCESS_SECRET && process.env.ADMIN_ACCESS_SECRET.trim()),
          supabaseConfigured: true,
          schemaWarning: error.message || error.code || 'Profiles table not found',
        });
        return;
      }

      res.json({
        hasAdmin: (count ?? 0) > 0,
        envSecretConfigured: Boolean(process.env.ADMIN_ACCESS_SECRET && process.env.ADMIN_ACCESS_SECRET.trim()),
        supabaseConfigured: true,
      });
    } catch (error) {
      console.error('Failed to check admin status:', error);
      res.status(500).json({ error: 'Unable to check administrator status.' });
    }
  });

  app.post('/api/auth/admin/bootstrap', async (req, res) => {
    const env = getSupabaseEnv();
    if (!env.hasServerConfig) {
      res.status(503).json({
        error: 'Supabase secrets (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY) are required.',
      });
      return;
    }

    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
      const adminSecret = typeof req.body?.adminSecret === 'string' ? req.body.adminSecret : '';

      const envSecret = process.env.ADMIN_ACCESS_SECRET ? process.env.ADMIN_ACCESS_SECRET.trim() : '';
      const admin = getSupabaseAdmin();

      const { count: adminCount, error: countErr } = await admin
        .from('profiles')
        .select('id', { count: 'exact' })
        .eq('role', 'admin')
        .limit(1);

      if (countErr) {
        res.status(503).json({
          error: `Supabase profiles table not ready: ${countErr.message || countErr.code || 'Run SQL migrations'}`,
        });
        return;
      }

      const hasAdmin = (adminCount ?? 0) > 0;

      if (envSecret) {
        if (!adminSecret || !safeCompareStrings(adminSecret, envSecret)) {
          res.status(403).json({ error: 'Invalid administrator access passcode.' });
          return;
        }
      } else if (hasAdmin) {
        res.status(403).json({
          error: 'An administrator account has already been claimed. Please sign in with administrator credentials.',
        });
        return;
      }

      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please provide a valid administrator email.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
        return;
      }
      if (fullName.length < 2) {
        res.status(400).json({ error: 'Please provide your full name.' });
        return;
      }

      const { data: existingUsers } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const existingAuthUser = existingUsers?.users?.find((u) => u.email?.toLowerCase() === email);

      let userId: string;
      if (existingAuthUser) {
        if (!envSecret) {
          res.status(409).json({
            error:
              'An account with this email already exists. Please use a new administrator email or set ADMIN_ACCESS_SECRET.',
          });
          return;
        }
        const { data: updatedUser, error: updErr } = await admin.auth.admin.updateUserById(existingAuthUser.id, {
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName },
        });
        if (updErr || !updatedUser.user) {
          throw new Error(updErr?.message || 'Unable to update administrator account.');
        }
        userId = updatedUser.user.id;
      } else {
        const { data: createdUser, error: createErr } = await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName },
        });
        if (createErr || !createdUser.user) {
          throw new Error(createErr?.message || 'Unable to create administrator account.');
        }
        userId = createdUser.user.id;
      }

      const { error: profErr } = await admin.from('profiles').upsert(
        {
          id: userId,
          email,
          full_name: fullName,
          role: 'admin',
          bio: 'Library Administrator',
        },
        { onConflict: 'id' }
      );
      if (profErr) {
        throw new Error(profErr.message);
      }

      await admin.from('user_interests').upsert(
        [
          { user_id: userId, category: 'Programming' },
          { user_id: userId, category: 'Reference Books' },
        ],
        { onConflict: 'user_id,category', ignoreDuplicates: true }
      );

      const anonClient = createAnonSupabaseClient();
      const { data: signInData, error: signInErr } = await anonClient.auth.signInWithPassword({
        email,
        password,
      });
      if (signInErr || !signInData.session) {
        throw new Error(signInErr?.message || 'Administrator created, but automatic sign-in failed.');
      }

      const user = await loadAuthUserProfile(userId, email, fullName);
      res.status(201).json({
        session: {
          access_token: signInData.session.access_token,
          refresh_token: signInData.session.refresh_token,
        },
        user,
      });
    } catch (error) {
      console.error('Admin bootstrap error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to complete administrator setup.',
      });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/sync-profile', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const fullName =
        typeof req.body?.fullName === 'string' && req.body.fullName.trim().length >= 2
          ? req.body.fullName.trim()
          : req.user!.fullName;

      const rawInterests = Array.isArray(req.body?.interests) ? req.body.interests : null;
      const admin = getSupabaseAdmin();

      await admin
        .from('profiles')
        .upsert(
          {
            id: req.user!.id,
            email: req.user!.email,
            full_name: fullName,
          },
          { onConflict: 'id' }
        );

      if (rawInterests) {
        const validInterests = rawInterests.filter(
          (c: unknown): c is string => typeof c === 'string' && ALLOWED_CATEGORIES.includes(c)
        );
        await admin.from('user_interests').delete().eq('user_id', req.user!.id);
        if (validInterests.length > 0) {
          await admin.from('user_interests').insert(
            validInterests.map((category: string) => ({
              user_id: req.user!.id,
              category,
            }))
          );
        }
      }

      const updatedUser = await loadAuthUserProfile(req.user!.id, req.user!.email, fullName);
      res.json({ user: updatedUser });
    } catch (error) {
      console.error('Sync profile error:', error);
      res.status(500).json({ error: 'Unable to synchronize user profile.' });
    }
  });

  app.put('/api/auth/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : req.user!.fullName;
      const preferredLanguage =
        typeof req.body?.preferredLanguage === 'string'
          ? req.body.preferredLanguage.trim()
          : req.user!.preferredLanguage;
      const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim().slice(0, 300) : req.user!.bio;
      const rawInterests = Array.isArray(req.body?.interests) ? req.body.interests : req.user!.interests;
      const validInterests = rawInterests.filter(
        (c: unknown): c is string => typeof c === 'string' && ALLOWED_CATEGORIES.includes(c)
      );

      if (fullName.length < 2) {
        res.status(400).json({ error: 'Full name must be at least 2 characters.' });
        return;
      }

      const client = req.userClient!;
      const { error: profErr } = await client
        .from('profiles')
        .update({
          full_name: fullName,
          preferred_language: preferredLanguage || 'English',
          bio,
          updated_at: new Date().toISOString(),
        })
        .eq('id', req.user!.id);

      if (profErr) {
        throw new Error(profErr.message);
      }

      const { error: delErr } = await client.from('user_interests').delete().eq('user_id', req.user!.id);
      if (delErr) {
        throw new Error(delErr.message);
      }

      if (validInterests.length > 0) {
        const { error: insErr } = await client.from('user_interests').insert(
          validInterests.map((category: string) => ({
            user_id: req.user!.id,
            category,
          }))
        );
        if (insErr) {
          throw new Error(insErr.message);
        }
      }

      const updatedUser = await loadAuthUserProfile(req.user!.id, req.user!.email, fullName);
      res.json({ user: updatedUser });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to update profile.' });
    }
  });

  // ==========================================
  // DASHBOARD & PERSONALIZED LIBRARY ROUTES
  // ==========================================

  app.get('/api/dashboard', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureBooksSeeded();
      const client = req.userClient!;
      const userId = req.user!.id;
      const interests = req.user!.interests;

      const [booksRes, readingRes, searchRes] = await Promise.all([
        client.from('books').select('*').order('popularity_score', { ascending: false }),
        client
          .from('reading_history')
          .select('*, books(*)')
          .eq('user_id', userId)
          .order('last_opened_at', { ascending: false }),
        client
          .from('search_history')
          .select('id, query, category_filter, results_count, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(6),
      ]);

      if (booksRes.error) throw new Error(booksRes.error.message);
      if (readingRes.error) throw new Error(readingRes.error.message);
      if (searchRes.error) throw new Error(searchRes.error.message);

      const allBooks = (booksRes.data || []) as SupabaseBookRow[];
      const userRecords = (readingRes.data || []) as unknown as {
        book_id: string;
        status: string;
        current_page: number;
        total_pages: number;
        progress_percent: number;
        last_opened_at: string;
        books: SupabaseBookRow | SupabaseBookRow[] | null;
      }[];

      const currentlyReading = userRecords.filter((r) => r.status === 'reading');
      const finished = userRecords.filter((r) => r.status === 'finished');
      const saved = userRecords.filter((r) => r.status === 'saved');

      const recordByBookId = new Map<string, (typeof userRecords)[number]>();
      userRecords.forEach((r) => recordByBookId.set(r.book_id, r));

      const enrichBook = (b: SupabaseBookRow) => {
        const rec = recordByBookId.get(b.id);
        return {
          ...mapBookRow(b),
          userStatus: rec ? rec.status : null,
          currentPage: rec ? rec.current_page : 1,
          progressPercent: rec ? rec.progress_percent : 0,
        };
      };

      const recommendedPool = allBooks.filter((b) => interests.includes(b.category));
      const fallbackPool = allBooks.filter((b) => !interests.includes(b.category));
      const recommendedBooks = [...recommendedPool, ...fallbackPool].slice(0, 6).map(enrichBook);

      const recentlyAddedBooks = [...allBooks]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 6)
        .map(enrichBook);

      const popularBooks = allBooks.slice(0, 6).map(enrichBook);

      const continueReading = currentlyReading
        .map((r) => ({
          rec: r,
          book: Array.isArray(r.books) ? (r.books[0] ?? null) : r.books,
        }))
        .filter((item): item is { rec: (typeof userRecords)[number]; book: SupabaseBookRow } => Boolean(item.book))
        .slice(0, 4)
        .map(({ rec: r, book: b }) => ({
          bookId: r.book_id,
          title: b.title,
          author: b.author,
          subject: b.subject,
          category: b.category,
          bookType: b.book_type,
          coverImage: b.cover_image,
          currentPage: r.current_page,
          totalPages: r.total_pages,
          progressPercent: r.progress_percent,
          lastOpenedAt: r.last_opened_at,
        }));

      res.json({
        stats: {
          currentlyReadingCount: currentlyReading.length,
          completedBooksCount: finished.length,
          savedBooksCount: saved.length,
          totalCatalogCount: allBooks.length,
        },
        continueReading,
        recommendedBooks,
        recentlyAddedBooks,
        popularBooks,
        recentSearches: searchRes.data || [],
      });
    } catch (error) {
      console.error('Dashboard error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load dashboard.' });
    }
  });

  // ==========================================
  // BOOK SEARCH & CATALOG ROUTES
  // ==========================================

  app.get('/api/books', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureBooksSeeded();
      const client = req.userClient!;
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : 'All Books';
      const recordSearch = req.query.recordSearch === '1';

      let queryBuilder = client
        .from('books')
        .select('*')
        .order('popularity_score', { ascending: false })
        .order('created_at', { ascending: false });

      if (category && category !== 'All Books') {
        queryBuilder = queryBuilder.eq('category', category);
      }

      if (q) {
        const cleanQ = sanitizeSearchToken(q);
        if (cleanQ) {
          const pattern = `%${cleanQ}%`;
          queryBuilder = queryBuilder.or(
            `title.ilike.${pattern},author.ilike.${pattern},subject.ilike.${pattern},keywords.ilike.${pattern},description.ilike.${pattern}`
          );
        }
      }

      const [booksRes, recordsRes] = await Promise.all([
        queryBuilder,
        client.from('reading_history').select('book_id, status, current_page, progress_percent').eq('user_id', req.user!.id),
      ]);

      if (booksRes.error) throw new Error(booksRes.error.message);
      if (recordsRes.error) throw new Error(recordsRes.error.message);

      const rows = (booksRes.data || []) as SupabaseBookRow[];
      const recordMap = new Map(
        (recordsRes.data || []).map((r) => [
          r.book_id as string,
          r as { book_id: string; status: string; current_page: number; progress_percent: number },
        ])
      );

      if (recordSearch && (q.length > 0 || (category && category !== 'All Books'))) {
        await client.from('search_history').insert({
          user_id: req.user!.id,
          query: q,
          category_filter: category || 'All Books',
          results_count: rows.length,
        });
      }

      const books = rows.map((row) => {
        const rec = recordMap.get(row.id);
        return {
          ...mapBookRow(row),
          userStatus: rec ? rec.status : null,
          currentPage: rec ? rec.current_page : 1,
          progressPercent: rec ? rec.progress_percent : 0,
        };
      });

      res.json({ books });
    } catch (error) {
      console.error('Search books error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to search books.' });
    }
  });

  app.get('/api/search-history', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { data, error } = await req.userClient!
        .from('search_history')
        .select('id, query, category_filter, results_count, created_at')
        .eq('user_id', req.user!.id)
        .order('created_at', { ascending: false })
        .limit(30);

      if (error) throw new Error(error.message);
      res.json({ history: data || [] });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load search history.' });
    }
  });

  app.delete('/api/search-history', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { error } = await req.userClient!.from('search_history').delete().eq('user_id', req.user!.id);
      if (error) throw new Error(error.message);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to clear search history.' });
    }
  });

  app.delete('/api/search-history/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { error } = await req.userClient!
        .from('search_history')
        .delete()
        .eq('id', req.params.id)
        .eq('user_id', req.user!.id);
      if (error) throw new Error(error.message);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to delete search item.' });
    }
  });

  app.get('/api/books/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureBooksSeeded();
      const client = req.userClient!;

      const [bookRes, recRes] = await Promise.all([
        client.from('books').select('*').eq('id', req.params.id).maybeSingle(),
        client
          .from('reading_history')
          .select('status, current_page, total_pages, progress_percent, last_opened_at')
          .eq('user_id', req.user!.id)
          .eq('book_id', req.params.id)
          .maybeSingle(),
      ]);

      if (bookRes.error) throw new Error(bookRes.error.message);
      if (!bookRes.data) {
        res.status(404).json({ error: 'Book not found.' });
        return;
      }

      const row = bookRes.data as SupabaseBookRow;
      const chapters = parseChapters(row.chapters_json);
      const rec = recRes.data as
        | { status: string; current_page: number; total_pages: number; progress_percent: number; last_opened_at: string }
        | null;

      res.json({
        book: {
          ...mapBookRow(row),
          chapters,
        },
        readingRecord: rec
          ? {
              status: rec.status,
              currentPage: rec.current_page,
              totalPages: rec.total_pages,
              progressPercent: rec.progress_percent,
              lastOpenedAt: rec.last_opened_at,
            }
          : null,
      });
    } catch (error) {
      console.error('Get book error:', error);
      res.status(500).json({ error: 'Unable to load book details.' });
    }
  });

  app.get('/api/books/:id/pdf', async (req, res) => {
    try {
      const authResult = await authenticateRequest(req);
      if (!authResult) {
        res.status(401).json({ error: 'Authentication required to access book PDF.' });
        return;
      }

      const { data: row, error } = await authResult.userClient
        .from('books')
        .select('*')
        .eq('id', req.params.id)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!row) {
        res.status(404).json({ error: 'Book not found.' });
        return;
      }

      const bookRow = row as SupabaseBookRow;
      const chapters = parseChapters(bookRow.chapters_json);

      const pdfBytes = await getOrGenerateBookPdf({
        id: bookRow.id,
        title: bookRow.title,
        author: bookRow.author,
        subject: bookRow.subject,
        category: bookRow.category,
        publicationYear: bookRow.publication_year,
        language: bookRow.language,
        description: bookRow.description,
        pdfFilename: bookRow.pdf_filename,
        chapters,
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${bookRow.id}.pdf"`);
      res.send(Buffer.from(pdfBytes));
    } catch (error) {
      console.error('PDF stream error:', error);
      res.status(500).json({ error: 'Unable to render PDF document.' });
    }
  });

  app.post('/api/books/upload-pdf', requireAuth, upload.single('pdf'), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Please select a PDF file to upload.' });
        return;
      }
      if (!validatePdfBuffer(req.file.buffer)) {
        res.status(400).json({ error: 'Invalid file format. Only authentic PDF files are supported.' });
        return;
      }

      const title =
        typeof req.body?.title === 'string' && req.body.title.trim()
          ? req.body.title.trim()
          : req.file.originalname.replace(/\.pdf$/i, '');
      const author =
        typeof req.body?.author === 'string' && req.body.author.trim() ? req.body.author.trim() : req.user!.fullName;
      const subject =
        typeof req.body?.subject === 'string' && req.body.subject.trim()
          ? req.body.subject.trim()
          : 'Personal Document';
      const category =
        typeof req.body?.category === 'string' && ALLOWED_CATEGORIES.includes(req.body.category)
          ? req.body.category
          : 'Other Categories';
      const description =
        typeof req.body?.description === 'string' && req.body.description.trim()
          ? req.body.description.trim()
          : 'Authorized personal PDF document uploaded for in-browser reading.';
      const language =
        typeof req.body?.language === 'string' && req.body.language.trim() ? req.body.language.trim() : 'English';
      const publicationYear = Number(req.body?.publicationYear) || new Date().getFullYear();

      const pdfDoc = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
      const pageCount = Math.max(1, pdfDoc.getPageCount());

      const filename = `${crypto.randomUUID()}.pdf`;
      const targetPath = resolveSafeUploadPath(filename);
      if (!targetPath) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }
      fs.writeFileSync(targetPath, req.file.buffer);

      const bookId = `book-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();

      const client = req.userClient!;
      const { data: createdBook, error: insertErr } = await client
        .from('books')
        .insert({
          id: bookId,
          title,
          author,
          subject,
          category,
          description,
          book_type: 'Uploaded PDF',
          publication_year: publicationYear,
          language,
          pages: pageCount,
          cover_image: '',
          keywords: `${category.toLowerCase()}, pdf, uploaded, ${subject.toLowerCase()}`,
          popularity_score: 50,
          pdf_filename: filename,
          chapters_json: [],
          created_by: req.user!.id,
          created_at: now,
        })
        .select('*')
        .single();

      if (insertErr) throw new Error(insertErr.message);

      await client.from('reading_history').insert({
        user_id: req.user!.id,
        book_id: bookId,
        status: 'reading',
        current_page: 1,
        total_pages: pageCount,
        progress_percent: Math.round((1 / pageCount) * 100),
        last_opened_at: now,
        updated_at: now,
      });

      res.status(201).json({ book: mapBookRow(createdBook as SupabaseBookRow) });
    } catch (error) {
      console.error('Upload PDF error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to process PDF file.' });
    }
  });

  // ==========================================
  // MY BOOKS & READING HISTORY ROUTES
  // ==========================================

  app.get('/api/reading', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { data, error } = await req.userClient!
        .from('reading_history')
        .select('id, book_id, status, current_page, total_pages, progress_percent, last_opened_at, updated_at, books(*)')
        .eq('user_id', req.user!.id)
        .order('last_opened_at', { ascending: false });

      if (error) throw new Error(error.message);

      const rows = (data || []) as unknown as {
        id: string;
        book_id: string;
        status: string;
        current_page: number;
        total_pages: number;
        progress_percent: number;
        last_opened_at: string;
        books: SupabaseBookRow | SupabaseBookRow[] | null;
      }[];

      const items = rows
        .map((r) => ({
          rec: r,
          book: Array.isArray(r.books) ? (r.books[0] ?? null) : r.books,
        }))
        .filter((entry): entry is { rec: (typeof rows)[number]; book: SupabaseBookRow } => Boolean(entry.book))
        .map(({ rec: r, book: b }) => ({
          id: r.id,
          bookId: r.book_id,
          status: r.status,
          currentPage: r.current_page,
          totalPages: r.total_pages,
          progressPercent: r.progress_percent,
          lastOpenedAt: r.last_opened_at,
          title: b.title,
          author: b.author,
          subject: b.subject,
          category: b.category,
          bookType: b.book_type,
          coverImage: b.cover_image,
          pages: b.pages,
          publicationYear: b.publication_year,
          language: b.language,
        }));

      res.json({
        currentlyReading: items.filter((i) => i.status === 'reading'),
        finishedBooks: items.filter((i) => i.status === 'finished'),
        savedBooks: items.filter((i) => i.status === 'saved'),
        all: items,
      });
    } catch (error) {
      console.error('Get reading history error:', error);
      res.status(500).json({ error: 'Unable to load reading history.' });
    }
  });

  app.post('/api/reading/:bookId', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const client = req.userClient!;
      const { data: book, error: bookErr } = await client
        .from('books')
        .select('id, pages, popularity_score')
        .eq('id', req.params.bookId)
        .maybeSingle();

      if (bookErr) throw new Error(bookErr.message);
      if (!book) {
        res.status(404).json({ error: 'Book not found.' });
        return;
      }

      const { data: existing } = await client
        .from('reading_history')
        .select('id, status, current_page, total_pages, progress_percent')
        .eq('user_id', req.user!.id)
        .eq('book_id', book.id)
        .maybeSingle();

      const requestedStatus =
        typeof req.body?.status === 'string' && ALLOWED_STATUSES.includes(req.body.status)
          ? req.body.status
          : existing?.status || 'reading';

      const totalPages = Math.max(1, Number(req.body?.totalPages) || existing?.total_pages || book.pages);
      let currentPage = Math.max(1, Math.min(totalPages, Number(req.body?.currentPage) || existing?.current_page || 1));

      if (requestedStatus === 'finished') {
        currentPage = totalPages;
      }

      const progressPercent =
        requestedStatus === 'finished'
          ? 100
          : requestedStatus === 'saved' && !existing
          ? 0
          : Math.min(100, Math.max(1, Math.round((currentPage / totalPages) * 100)));

      const now = new Date().toISOString();

      const { error: upsertErr } = await client.from('reading_history').upsert(
        {
          user_id: req.user!.id,
          book_id: book.id,
          status: requestedStatus,
          current_page: currentPage,
          total_pages: totalPages,
          progress_percent: progressPercent,
          last_opened_at: now,
          updated_at: now,
        },
        { onConflict: 'user_id,book_id' }
      );

      if (upsertErr) throw new Error(upsertErr.message);

      if (!existing) {
        const admin = getSupabaseAdmin();
        await admin
          .from('books')
          .update({ popularity_score: (book.popularity_score || 0) + 1 })
          .eq('id', book.id);
      }

      res.json({
        readingRecord: {
          status: requestedStatus,
          currentPage,
          totalPages,
          progressPercent,
          lastOpenedAt: now,
        },
      });
    } catch (error) {
      console.error('Save reading progress error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to save reading progress.' });
    }
  });

  app.delete('/api/reading/:bookId', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { error } = await req.userClient!
        .from('reading_history')
        .delete()
        .eq('user_id', req.user!.id)
        .eq('book_id', req.params.bookId);
      if (error) throw new Error(error.message);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: 'Unable to remove book from reading history.' });
    }
  });

  // ==========================================
  // ADMIN ROUTES
  // ==========================================

  app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
    try {
      await ensureBooksSeeded();
      const admin = getSupabaseAdmin();

      const [booksRes, usersRes, readsCountRes, searchCountRes] = await Promise.all([
        admin.from('books').select('*').order('created_at', { ascending: false }),
        admin
          .from('profiles')
          .select('id, email, full_name, role, preferred_language, created_at')
          .order('created_at', { ascending: false }),
        admin.from('reading_history').select('id', { count: 'exact' }).limit(1),
        admin.from('search_history').select('id', { count: 'exact' }).limit(1),
      ]);

      if (booksRes.error) throw new Error(booksRes.error.message);
      if (usersRes.error) throw new Error(usersRes.error.message);

      const books = (booksRes.data || []) as SupabaseBookRow[];
      const users = usersRes.data || [];

      res.json({
        metrics: {
          totalBooks: books.length,
          totalUsers: users.length,
          totalReads: readsCountRes.count ?? 0,
          totalSearches: searchCountRes.count ?? 0,
        },
        users: users.map((u) => ({
          id: u.id,
          email: u.email,
          fullName: u.full_name,
          role: u.role,
          preferredLanguage: u.preferred_language,
          createdAt: u.created_at,
        })),
        books: books.map(mapBookRow),
      });
    } catch (error) {
      console.error('Admin overview error:', error);
      res.status(500).json({ error: 'Unable to load admin overview.' });
    }
  });

  app.post('/api/admin/books', requireAuth, requireAdmin, upload.single('pdf'), async (req: AuthenticatedRequest, res) => {
    try {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const author = typeof req.body?.author === 'string' ? req.body.author.trim() : '';
      const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
      const category =
        typeof req.body?.category === 'string' && ALLOWED_CATEGORIES.includes(req.body.category)
          ? req.body.category
          : 'Other Categories';
      const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const bookType =
        typeof req.body?.bookType === 'string' && req.body.bookType.trim() ? req.body.bookType.trim() : 'Digital Book';
      const publicationYear = Number(req.body?.publicationYear) || new Date().getFullYear();
      const language =
        typeof req.body?.language === 'string' && req.body.language.trim() ? req.body.language.trim() : 'English';
      const keywords = typeof req.body?.keywords === 'string' ? req.body.keywords.trim() : `${category}, ${subject}`;
      const contentBody = typeof req.body?.content === 'string' ? req.body.content.trim() : '';

      if (!title || !author || !subject || !description) {
        res.status(400).json({ error: 'Title, author, subject, and description are required.' });
        return;
      }

      let pdfFilename: string | null = null;
      let pageCount = Math.max(1, Number(req.body?.pages) || 4);
      let chapters: BookChapter[] = [];

      if (req.file) {
        if (!validatePdfBuffer(req.file.buffer)) {
          res.status(400).json({ error: 'Uploaded file is not a valid PDF document.' });
          return;
        }
        const pdfDoc = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
        pageCount = Math.max(1, pdfDoc.getPageCount());
        pdfFilename = `${crypto.randomUUID()}.pdf`;
        const safePath = resolveSafeUploadPath(pdfFilename);
        if (!safePath) {
          res.status(400).json({ error: 'Invalid upload filename.' });
          return;
        }
        fs.writeFileSync(safePath, req.file.buffer);
      } else {
        const chapterText =
          contentBody ||
          `${description}\n\nThis authorized digital volume is available in the Kitab Shelf academic collection for study, annotation, and reference.`;
        chapters = [
          {
            title: 'Introduction & Overview',
            body: chapterText,
          },
          {
            title: 'Core Concepts & Reading Notes',
            body: `Subject: ${subject}\n\nAuthor: ${author}\n\nReaders can progress through each chapter using the in-browser PDF reader with real-time progress tracking.`,
          },
        ];
        pageCount = 2 + chapters.length;
      }

      const bookId = `book-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();

      const admin = getSupabaseAdmin();
      const { data: created, error } = await admin
        .from('books')
        .insert({
          id: bookId,
          title,
          author,
          subject,
          category,
          description,
          book_type: req.file ? 'Uploaded PDF' : bookType,
          publication_year: publicationYear,
          language,
          pages: pageCount,
          cover_image: '',
          keywords,
          popularity_score: 60,
          pdf_filename: pdfFilename,
          chapters_json: chapters,
          created_by: req.user!.id,
          created_at: now,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      res.status(201).json({ book: mapBookRow(created as SupabaseBookRow) });
    } catch (error) {
      console.error('Admin add book error:', error);
      res.status(500).json({ error: 'Unable to publish book to catalog.' });
    }
  });

  app.put('/api/admin/books/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const admin = getSupabaseAdmin();
      const { data: existing, error: fetchErr } = await admin
        .from('books')
        .select('*')
        .eq('id', req.params.id)
        .maybeSingle();

      if (fetchErr) throw new Error(fetchErr.message);
      if (!existing) {
        res.status(404).json({ error: 'Book not found.' });
        return;
      }

      const row = existing as SupabaseBookRow;
      const title = typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim() : row.title;
      const author = typeof req.body?.author === 'string' && req.body.author.trim() ? req.body.author.trim() : row.author;
      const subject =
        typeof req.body?.subject === 'string' && req.body.subject.trim() ? req.body.subject.trim() : row.subject;
      const category =
        typeof req.body?.category === 'string' && ALLOWED_CATEGORIES.includes(req.body.category)
          ? req.body.category
          : row.category;
      const description =
        typeof req.body?.description === 'string' && req.body.description.trim()
          ? req.body.description.trim()
          : row.description;
      const publicationYear = Number(req.body?.publicationYear) || row.publication_year;
      const language =
        typeof req.body?.language === 'string' && req.body.language.trim() ? req.body.language.trim() : row.language;

      const { data: updated, error: updErr } = await admin
        .from('books')
        .update({
          title,
          author,
          subject,
          category,
          description,
          publication_year: publicationYear,
          language,
        })
        .eq('id', row.id)
        .select('*')
        .single();

      if (updErr) throw new Error(updErr.message);
      res.json({ book: mapBookRow(updated as SupabaseBookRow) });
    } catch (error) {
      console.error('Admin update book error:', error);
      res.status(500).json({ error: 'Unable to update book.' });
    }
  });

  app.delete('/api/admin/books/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const admin = getSupabaseAdmin();
      const { data: existing, error: fetchErr } = await admin
        .from('books')
        .select('pdf_filename')
        .eq('id', req.params.id)
        .maybeSingle();

      if (fetchErr) throw new Error(fetchErr.message);
      if (!existing) {
        res.status(404).json({ error: 'Book not found.' });
        return;
      }

      if (existing.pdf_filename) {
        const safePath = resolveSafeUploadPath(existing.pdf_filename);
        if (safePath && fs.existsSync(safePath)) {
          fs.unlinkSync(safePath);
        }
      }

      const { error: delErr } = await admin.from('books').delete().eq('id', req.params.id);
      if (delErr) throw new Error(delErr.message);
      res.json({ ok: true });
    } catch (error) {
      console.error('Admin delete book error:', error);
      res.status(500).json({ error: 'Unable to delete book.' });
    }
  });

  app.patch('/api/admin/users/:id/role', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const targetRole = req.body?.role === 'admin' ? 'admin' : 'reader';
      const admin = getSupabaseAdmin();

      if (req.params.id === req.user!.id && targetRole !== 'admin') {
        const { count } = await admin
          .from('profiles')
          .select('id', { count: 'exact' })
          .eq('role', 'admin')
          .limit(1);

        if ((count ?? 0) <= 1) {
          res.status(400).json({ error: 'Cannot remove the last remaining administrator.' });
          return;
        }
      }

      const { error } = await admin
        .from('profiles')
        .update({ role: targetRole, updated_at: new Date().toISOString() })
        .eq('id', req.params.id);

      if (error) throw new Error(error.message);
      res.json({ ok: true });
    } catch (error) {
      console.error('Admin role update error:', error);
      res.status(500).json({ error: 'Unable to update user role.' });
    }
  });

  // ==========================================
  // CONTACT INQUIRIES ROUTES
  // ==========================================

  app.post('/api/contact', async (req, res) => {
    const env = getSupabaseEnv();
    if (!env.hasServerConfig) {
      res.status(503).json({
        error: 'Supabase secrets (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY) are not configured.',
      });
      return;
    }

    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : 'General Inquiry';
      const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

      if (name.length < 2) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (subject.length < 3) {
        res.status(400).json({ error: 'Please provide an inquiry subject.' });
        return;
      }
      if (message.length < 10) {
        res.status(400).json({ error: 'Please include at least 10 characters in your message.' });
        return;
      }

      const authResult = await authenticateRequest(req).catch(() => null);
      const id = `INQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const now = new Date().toISOString();

      const admin = getSupabaseAdmin();
      const { error } = await admin.from('contact_messages').insert({
        id,
        name: name.slice(0, 120),
        email: email.slice(0, 160),
        topic: topic.slice(0, 80),
        subject: subject.slice(0, 200),
        message: message.slice(0, 3000),
        user_id: authResult?.user.id || null,
        created_at: now,
      });

      if (error) throw new Error(error.message);

      res.status(201).json({
        referenceId: id,
        submittedAt: now,
        message: 'Your inquiry has been received by the Kitab Shelf library team.',
      });
    } catch (error) {
      console.error('Contact form error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to submit your message right now.' });
    }
  });

  app.get('/api/admin/messages', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const admin = getSupabaseAdmin();
      const { data, error } = await admin
        .from('contact_messages')
        .select('id, name, email, topic, subject, message, created_at')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw new Error(error.message);
      res.json({ messages: data || [] });
    } catch (error) {
      console.error('Admin messages error:', error);
      res.status(500).json({ error: 'Unable to load contact inquiries.' });
    }
  });

  // ==========================================
  // VITE / STATIC SERVING
  // ==========================================

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kitab Shelf server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Kitab Shelf server:', err);
  process.exit(1);
});
