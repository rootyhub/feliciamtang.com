-- Tighten RLS for feliciamtang.com
-- Run this in your Supabase SQL Editor.
--
-- Before: anon (anyone with the public anon key — i.e. any visitor) could
-- INSERT / UPDATE / DELETE on every table. The anon key ships in the JS
-- bundle, so anyone could wipe pages, habits, notes, settings via curl.
--
-- After:
--   * SELECT stays public for everything visitors need to read.
--   * Writes on `pages`, `habits`, `habit_logs`, `settings` are restricted to
--     authenticated users (i.e. you, logged in via Supabase Studio, or any
--     server code using the service_role key — which bypasses RLS anyway).
--   * `notes` keeps anon INSERT so the "write me a note!" composer works,
--     but anon UPDATE/DELETE is removed.
-- ----------------------------------------------------------------------------

BEGIN;

-- pages ----------------------------------------------------------------------
DROP POLICY IF EXISTS "Anon insert" ON pages;
DROP POLICY IF EXISTS "Anon update" ON pages;
DROP POLICY IF EXISTS "Anon delete" ON pages;
CREATE POLICY "Authenticated insert" ON pages
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated update" ON pages
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated delete" ON pages
  FOR DELETE TO authenticated USING (true);

-- habits ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Anon insert" ON habits;
DROP POLICY IF EXISTS "Anon update" ON habits;
DROP POLICY IF EXISTS "Anon delete" ON habits;
CREATE POLICY "Authenticated insert" ON habits
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated update" ON habits
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated delete" ON habits
  FOR DELETE TO authenticated USING (true);

-- habit_logs -----------------------------------------------------------------
DROP POLICY IF EXISTS "Anon insert" ON habit_logs;
DROP POLICY IF EXISTS "Anon update" ON habit_logs;
DROP POLICY IF EXISTS "Anon delete" ON habit_logs;
CREATE POLICY "Authenticated insert" ON habit_logs
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated update" ON habit_logs
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated delete" ON habit_logs
  FOR DELETE TO authenticated USING (true);

-- settings -------------------------------------------------------------------
DROP POLICY IF EXISTS "Anon insert" ON settings;
DROP POLICY IF EXISTS "Anon update" ON settings;
DROP POLICY IF EXISTS "Anon delete" ON settings;
CREATE POLICY "Authenticated insert" ON settings
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated update" ON settings
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated delete" ON settings
  FOR DELETE TO authenticated USING (true);

-- notes ----------------------------------------------------------------------
-- Visitors can still leave notes via the "write me a note!" composer,
-- but they can't update or delete anyone's notes.
DROP POLICY IF EXISTS "Anon insert" ON notes;
DROP POLICY IF EXISTS "Anon delete" ON notes;
CREATE POLICY "Anyone can leave a note" ON notes
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Authenticated delete" ON notes
  FOR DELETE TO authenticated USING (true);

COMMIT;
