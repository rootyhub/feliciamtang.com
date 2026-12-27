-- Habitgotchi tracker for feliciamtang.com
-- Run once in Supabase Studio -> SQL Editor. Safe to run again: it never deletes anything.
--
-- What it makes
--   pet_weeks          the weekly totals the website shows. Visitors can read it, nobody can change it.
--   pet_private.star   the star's secret, in a place visitors can't reach.
--   pet_sync()         the only way to change pet_weeks. It checks that a message was signed with the secret.
--
-- The star only sends totals per week. Which day something happened never leaves the star.

begin;

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.pet_weeks (
  week_start  date primary key check (extract(isodow from week_start) = 1),   -- always a Monday
  volleyball  smallint not null default 0,
  tennis      smallint not null default 0,
  gym         smallint not null default 0,
  hike        smallint not null default 0,
  friends     smallint not null default 0,
  projects    smallint not null default 0,
  updated_at  timestamptz not null default now()
);
alter table public.pet_weeks enable row level security;
revoke all on public.pet_weeks from anon, authenticated;
grant select on public.pet_weeks to anon, authenticated;
drop policy if exists "Anyone can see the weekly totals" on public.pet_weeks;
create policy "Anyone can see the weekly totals" on public.pet_weeks for select to anon, authenticated using (true);

create schema if not exists pet_private;
revoke all on schema pet_private from public, anon, authenticated;
create table if not exists pet_private.star (
  id         int primary key default 1 check (id = 1),
  secret     text not null check (length(secret) >= 40),
  last_sent  bigint not null default 0                                        -- stops old messages from being sent again
);
alter table pet_private.star enable row level security;
revoke all on pet_private.star from public, anon, authenticated;

-- A message looks like  1|<time>|<week>,<volleyball>,<tennis>,<gym>,<hike>,<friends>,<projects>;<week>,...
-- Week 0 starts on Monday, Dec 21, 2026.
create or replace function public.pet_sync(p_body text, p_sign text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  star pet_private.star%rowtype;
  sent bigint;
begin
  if p_body is null or p_sign is null or length(p_body) > 4000
     or p_body !~ '^1\|[0-9]{10}\|[0-9]{1,3}(,[0-9]{1,3}){6}(;[0-9]{1,3}(,[0-9]{1,3}){6})*$' then
    return 'bad message';
  end if;
  select * into star from pet_private.star where id = 1;
  if not found or lower(p_sign) is distinct from
     encode(extensions.hmac(convert_to(p_body, 'UTF8'), convert_to(star.secret, 'UTF8'), 'sha256'), 'hex') then
    return 'bad signature';
  end if;
  sent := split_part(p_body, '|', 2)::bigint;
  if sent > extract(epoch from now()) + 3600 then return 'bad clock'; end if;
  update pet_private.star set last_sent = sent where id = 1 and last_sent < sent;
  if not found then return 'old message'; end if;

  insert into public.pet_weeks as p (week_start, volleyball, tennis, gym, hike, friends, projects, updated_at)
  select date '2026-12-21' + 7 * w[1], w[2], w[3], w[4], w[5], w[6], w[7], now()
  from (select string_to_array(x, ',')::int[] as w
        from unnest(string_to_array(split_part(p_body, '|', 3), ';')) as x) as weeks
  on conflict (week_start) do update set
    volleyball = excluded.volleyball, tennis = excluded.tennis, gym = excluded.gym, hike = excluded.hike,
    friends = excluded.friends, projects = excluded.projects, updated_at = now();
  return 'ok';
end $$;
revoke all on function public.pet_sync(text, text) from public;
grant execute on function public.pet_sync(text, text) to anon, authenticated;

commit;
