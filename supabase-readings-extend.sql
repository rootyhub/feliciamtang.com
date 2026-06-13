-- Extend the `books` table to also hold research papers.
-- Run in Supabase Studio → SQL Editor.
--
-- After this:
--   * `kind` = 'book' (default) or 'paper'
--   * `link_url` = optional URL (arxiv, doi, blog post, etc.) — papers click through
--   * Existing rows are unchanged (default kind = 'book')
-- ----------------------------------------------------------------------------

ALTER TABLE books
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'book'
    CHECK (kind IN ('book', 'paper'));

ALTER TABLE books
  ADD COLUMN IF NOT EXISTS link_url TEXT;

CREATE INDEX IF NOT EXISTS idx_books_kind ON books(kind);

-- Example: add a paper you've read
-- INSERT INTO books (title, author, status, kind, link_url, cover_bg, cover_ink)
-- VALUES (
--   'Attention Is All You Need',
--   'Vaswani et al.',
--   'finished',
--   'paper',
--   'https://arxiv.org/abs/1706.03762',
--   '#2a3d6e', '#e0e8f4'
-- );
