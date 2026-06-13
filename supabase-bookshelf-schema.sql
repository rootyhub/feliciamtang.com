-- Bookshelf table for feliciamtang.com
-- Run this in Supabase Studio → SQL Editor.
--
-- Creates a `books` table the BookshelfSection component reads from, with
-- RLS policies that mirror the rest of the schema (public read, authenticated
-- writes only). Seeds the current 15 filler books so the bookshelf populates
-- immediately. Replace / edit them in Supabase Studio whenever you read
-- something new.
-- ----------------------------------------------------------------------------

BEGIN;

CREATE TABLE IF NOT EXISTS books (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title       TEXT NOT NULL,
  author      TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('reading', 'finished', 'want')),
  year        INTEGER,
  rating      SMALLINT CHECK (rating BETWEEN 1 AND 5),
  cover_url   TEXT,                -- optional: external cover image
  cover_bg    TEXT NOT NULL DEFAULT '#3a5d4a',  -- fallback colored "spine" bg
  cover_ink   TEXT NOT NULL DEFAULT '#f4ecd6',  -- text color on the spine
  notes       TEXT,                -- private notes / thoughts
  finished_at DATE,                -- when you finished (if status = finished)
  order_index INTEGER,             -- manual sort order, low → high
  created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_books_status ON books(status);
CREATE INDEX IF NOT EXISTS idx_books_order  ON books(order_index, created_at DESC);

ALTER TABLE books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read"          ON books;
DROP POLICY IF EXISTS "Authenticated insert" ON books;
DROP POLICY IF EXISTS "Authenticated update" ON books;
DROP POLICY IF EXISTS "Authenticated delete" ON books;

CREATE POLICY "Public read"          ON books FOR SELECT USING (true);
CREATE POLICY "Authenticated insert" ON books FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated update" ON books FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated delete" ON books FOR DELETE TO authenticated USING (true);

-- Seed the current filler list so the shelf isn't empty after migrating
INSERT INTO books (title, author, status, year, rating, cover_bg, cover_ink, order_index) VALUES
  ('A Visit from the Goon Squad',       'Jennifer Egan',       'reading',  NULL, NULL, '#3a5d4a', '#f4ecd6', 10),
  ('The Body Keeps the Score',          'Bessel van der Kolk', 'reading',  NULL, NULL, '#7d2e2e', '#f4ecd6', 11),
  ('Bluets',                            'Maggie Nelson',       'reading',  NULL, NULL, '#2a3d6e', '#e0e8f4', 12),

  ('Tomorrow, and Tomorrow, and Tomorrow', 'Gabrielle Zevin',  'finished', 2024, 5,    '#c4894a', '#2a1810', 20),
  ('Pachinko',                          'Min Jin Lee',         'finished', 2024, 5,    '#4a2e3a', '#f0d8b8', 21),
  ('Klara and the Sun',                 'Kazuo Ishiguro',      'finished', 2024, 4,    '#d8c878', '#2a1810', 22),
  ('All the Light We Cannot See',       'Anthony Doerr',       'finished', 2023, 4,    '#5a6a4a', '#f4ecd6', 23),
  ('A Little Life',                     'Hanya Yanagihara',    'finished', 2023, 5,    '#1a1a1a', '#e8c878', 24),
  ('The Name of the Wind',              'Patrick Rothfuss',    'finished', 2023, 4,    '#2e3a4a', '#d8b878', 25),
  ('Crying in H Mart',                  'Michelle Zauner',     'finished', 2023, 5,    '#b85878', '#f4ecd6', 26),

  ('The Overstory',                     'Richard Powers',      'want',     NULL, NULL, '#4a6a3a', '#f4ecd6', 30),
  ('Demon Copperhead',                  'Barbara Kingsolver',  'want',     NULL, NULL, '#8a3a2a', '#f4ecd6', 31),
  ('Trust',                             'Hernan Diaz',         'want',     NULL, NULL, '#1a3a4a', '#d8c878', 32),
  ('Stay True',                         'Hua Hsu',             'want',     NULL, NULL, '#c47878', '#2a1810', 33),
  ('The Idiot',                         'Elif Batuman',        'want',     NULL, NULL, '#5a3a6a', '#f4ecd6', 34);

COMMIT;
