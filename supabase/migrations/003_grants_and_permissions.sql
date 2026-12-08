-- Kitab Shelf: Role Permissions & PostgREST Schema Reload
-- Run this in your Supabase SQL Editor if you encounter "permission denied for table ..." errors.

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

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;

NOTIFY pgrst, 'reload schema';
