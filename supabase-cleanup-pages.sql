-- Remove "Bucket List" and "53 New Things" from MY PAGES
-- Run in Supabase Studio → SQL Editor.

DELETE FROM pages
WHERE title IN ('Bucket List', '53 New Things');
