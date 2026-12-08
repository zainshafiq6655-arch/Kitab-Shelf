-- Kitab Shelf: Initial Supabase PostgreSQL Schema, Triggers & Row Level Security
-- Run this migration in your Supabase SQL Editor (or via Supabase CLI).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. PROFILES TABLE (linked 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'reader' CHECK (role IN ('reader', 'admin')),
  preferred_language text NOT NULL DEFAULT 'English',
  bio text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. USER INTERESTS TABLE (personalized categories per user)
CREATE TABLE IF NOT EXISTS public.user_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, category)
);

-- 3. BOOKS TABLE (catalog & authorized PDFs)
CREATE TABLE IF NOT EXISTS public.books (
  id text PRIMARY KEY,
  title text NOT NULL,
  author text NOT NULL,
  subject text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  book_type text NOT NULL DEFAULT 'Digital Book',
  publication_year integer NOT NULL DEFAULT 2025,
  language text NOT NULL DEFAULT 'English',
  pages integer NOT NULL DEFAULT 1,
  cover_image text NOT NULL DEFAULT '',
  keywords text NOT NULL DEFAULT '',
  popularity_score integer NOT NULL DEFAULT 0,
  pdf_filename text,
  chapters_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. READING HISTORY TABLE (per-user shelf status & progress)
CREATE TABLE IF NOT EXISTS public.reading_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id text NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'saved' CHECK (status IN ('saved', 'reading', 'finished')),
  current_page integer NOT NULL DEFAULT 1,
  total_pages integer NOT NULL DEFAULT 1,
  progress_percent integer NOT NULL DEFAULT 0 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  last_opened_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id)
);

-- 5. SEARCH HISTORY TABLE (per-user search audit trail)
CREATE TABLE IF NOT EXISTS public.search_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  query text NOT NULL DEFAULT '',
  category_filter text NOT NULL DEFAULT 'All Books',
  results_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. CONTACT MESSAGES TABLE (support & editorial inquiries)
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  topic text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_books_category ON public.books(category);
CREATE INDEX IF NOT EXISTS idx_books_popularity ON public.books(popularity_score DESC);
CREATE INDEX IF NOT EXISTS idx_reading_history_user ON public.reading_history(user_id, last_opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_search_history_user ON public.search_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_interests_user ON public.user_interests(user_id);

-- ADMIN CHECK HELPER (SECURITY DEFINER avoids recursive RLS reads)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- PREVENT NON-ADMIN ROLE ESCALATION ON PROFILE UPDATES
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only administrators can modify account roles.';
    END IF;
  END IF;
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_role();

-- AUTO-CREATE PROFILE ON SUPABASE AUTH SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, 'Reader'), '@', 1)),
    'reader'
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- USER INTERESTS POLICIES
DROP POLICY IF EXISTS "Users manage own interests" ON public.user_interests;
CREATE POLICY "Users manage own interests"
  ON public.user_interests FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- BOOKS POLICIES
DROP POLICY IF EXISTS "Authenticated users can read catalog books" ON public.books;
CREATE POLICY "Authenticated users can read catalog books"
  ON public.books FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can upload own books" ON public.books;
CREATE POLICY "Authenticated users can upload own books"
  ON public.books FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by OR public.is_admin());

DROP POLICY IF EXISTS "Admins can update catalog books" ON public.books;
CREATE POLICY "Admins can update catalog books"
  ON public.books FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete catalog books" ON public.books;
CREATE POLICY "Admins can delete catalog books"
  ON public.books FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- READING HISTORY POLICIES
DROP POLICY IF EXISTS "Users manage own reading history" ON public.reading_history;
CREATE POLICY "Users manage own reading history"
  ON public.reading_history FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- SEARCH HISTORY POLICIES
DROP POLICY IF EXISTS "Users manage own search history" ON public.search_history;
CREATE POLICY "Users manage own search history"
  ON public.search_history FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- CONTACT MESSAGES POLICIES
DROP POLICY IF EXISTS "Anyone can submit contact messages" ON public.contact_messages;
CREATE POLICY "Anyone can submit contact messages"
  ON public.contact_messages FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can view contact messages" ON public.contact_messages;
CREATE POLICY "Admins can view contact messages"
  ON public.contact_messages FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- ==========================================
-- ROLE GRANTS FOR SUPABASE API ACCESS
-- ==========================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_interests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.books TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.reading_history TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.search_history TO authenticated;
GRANT SELECT, INSERT ON TABLE public.contact_messages TO authenticated;
GRANT INSERT ON TABLE public.contact_messages TO anon;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
