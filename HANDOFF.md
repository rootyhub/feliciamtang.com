# Project handoff — feliciamtang.com (May 2026 redesign)

A summary of what happened this session so a future-Felicia (or a fresh AI
session) can pick up cold. Everything below is reflected in the committed
code; this file is just the narrative.

## What changed at a glance

The whole site got a redesign. The original RES72-inspired layout was kept
(striped bars, dotted background, beveled `border-3d` frames, warm-grey
palette, MY PAGES + ABOUT two-column header), but the lower half of the
homepage is brand new.

New homepage section order, top to bottom:

1. **Horse portrait** — unchanged from the original, just sits at the top
   ([HorseOracle.tsx](components/HorseOracle.tsx))
2. **MY PAGES + ABOUT** — original two-column row (page list + write-a-note
   composer on the left, calligraphic name + welcome + Now Playing + Connect
   on the right)
3. **Catch my kittens!** — interactive 3D scene: a Sunday-Robotics-style white
   robot arm catches the four cats (Mr. Miyuki, Sergeant Seasame, Cloud,
   Dumpling) wandering on a red-plaid floor under a warm cream sky. Hold the
   red Catch button to grab the nearest cat; release to drop. Status badge
   in the header bar shows IDLE / GRASP / HOLDING [CAT NAME].
   ([RobotArmScene.tsx](components/RobotArmScene.tsx))
4. **Readings** — bookshelf grid with a single 5-tab filter
   (All / Reading / Finished / To Read / ¶ Papers). Books and research
   papers both live in the same `books` Supabase table.
   ([BookshelfSection.tsx](components/BookshelfSection.tsx),
   [lib/db/books.ts](lib/db/books.ts))

Removed: the entire admin mode, the orphan habit subsystem
(WeeklyHabitTracker, HabitMatrix, ProgressViewer, HabitManager,
YearlyVolumeGraph, `/habits` route), the "Recent Writing" section, and the
"Catalog of Projects" section.

## File map

- `app/page.tsx` — server-component homepage, composes the sections
- `app/layout.tsx` — loads JetBrains Mono + Press Start 2P + Pinyon Script
- `app/globals.css` — palette + JetBrains Mono as primary body font
- `app/blog/` — MDX blog (untouched, still works from `content/*.mdx`)
- `app/fonts/` — preview page to compare font candidates side by side; can be
  deleted whenever
- `components/HomeChrome.tsx` — outer striped-bar / dotted-bg frame, holds the
  dark-mode toggle and the DeployStamp
- `components/CareerPageContent.tsx` — custom layout for the "Career" page
  dialog (data is hardcoded; the Supabase `pages.body` field is synced to
  match for record-keeping)
- `components/DeployStamp.tsx` + `lib/armStatus.ts` + `components/ArmStatusBadge.tsx`
  — small ambient indicators
- `lib/db/books.ts` — Supabase fetcher for the bookshelf with a hardcoded
  fallback list so the shelf renders even without the table

## Supabase migrations — run order matters

`.env.local` already exists locally pointing at
`https://ngjjarhexhtcornryrlv.supabase.co`. Three SQL files in the repo root
need to be run, in order, in Supabase Studio → SQL Editor:

1. **`supabase-bookshelf-schema.sql`** — creates the `books` table with RLS,
   seeds 15 starter books. **NOT YET RUN as of this handoff.**
2. **`supabase-readings-extend.sql`** — adds `kind` (book | paper) and
   `link_url` columns. Run AFTER the bookshelf schema. **NOT YET RUN.**
3. **`supabase-rls-tighten.sql`** — locks down anon writes on every table
   except notes (so the "write me a note!" composer still works). **NOT YET
   RUN — this is the highest-priority follow-up. Until it runs, anyone with
   the public anon key can curl-delete your data.**

Also pending: **`supabase-cleanup-pages.sql`** is in the repo for record but
its DELETE was already executed live via the REST API during this session —
the "Bucket List" and "53 New Things" rows are gone.

## Security notes — important

Admin mode was deleted entirely (no `lib/auth.ts`, no `/login`, no `/admin`).
Content edits now happen via Supabase Studio or git deploys. **The legacy
hardcoded admin password `oiAGHSfoeilsdgnj1-1` is still in git history at
`rootyhub/feliciamtang.com`** — if you want it fully scrubbed, rewrite history
with `git filter-repo` or BFG. The credential is no longer live so it's
mainly hygiene.

The deferred-followups memory note at
`~/.claude/projects/-Users-feliciamtang/memory/feliciamtang_site_security_followups.md`
tracks the same details.

## Env vars

`.env.local` (gitignored) contains:
```
NEXT_PUBLIC_SUPABASE_URL=https://ngjjarhexhtcornryrlv.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<long anon key from Supabase dashboard>
```

`NEXT_PUBLIC_BUILD_TIME` is injected by `next.config.ts` at build time and
powers the "last updated" stamp at the bottom-left of the homepage. On
Vercel every deploy = fresh build = new timestamp.

## Cat name → style mapping (for future tweaks)

Inside `CAT_STYLES` in [RobotArmScene.tsx](components/RobotArmScene.tsx):

| Index | Visual | Name |
| --- | --- | --- |
| 0 | all white + blue eyes + black tail tip | **Mr. Miyuki** |
| 1 | grey tabby, wide-eyed surprised expression | **Sergeant Seasame** |
| 2 | all brown | **Dumpling** |
| 3 | white + brown striped back saddle | **Cloud** |

## Open / nice-to-haves

- Replace the four `EXTRA_SONGS` placeholders in `HeroSection.tsx` with songs
  Felicia actually likes (or move the playlist to Supabase as a `settings`
  row so she can edit it without deploying)
- Add real research papers to the `books` table once
  `supabase-readings-extend.sql` is run (use `kind='paper'`, `link_url=...`)
- Replace the placeholder `headingImage: '/careerstuff.jpg'` for "Pockets of
  Entropy" with its actual cover image
- Delete `@imgix/js-core` from `package.json` — unused leftover dep
- Optionally delete `app/fonts/` (the side-by-side font preview page)
- Optionally delete `components/FortuneMirror.tsx`, `ProjectsSection.tsx`,
  `VisitorNotes.tsx` — leftover from earlier drafts, no longer imported
