-- ════════════════════════════════════════════════════════════════════════════
-- COmodex — League lobby / host-controlled season start (OSM model)
-- ════════════════════════════════════════════════════════════════════════════
--
-- WHAT THIS FILE IS:
--   The product model for Leagues is OSM-style: the host controls when a
--   season begins and the roster locks at kickoff. v1 let anyone join a
--   running league at any time and started the clock ~1 minute after
--   creation — this file makes leagues sit in a "lobby" until the host
--   explicitly starts them.
--
--   Adds a `status` column to `leagues` ('lobby' | 'live'), a host-only
--   `start_league` RPC, and tightens `join_league_by_invite_code` to reject
--   joins once a live league's start moment has passed.
--
-- HOW TO RUN IT:
--   1. Supabase dashboard → SQL Editor → New query
--   2. Paste this entire file. Run.
--   3. Verify: leagues has a `status` column; new leagues default to
--      'lobby'; existing leagues were backfilled to 'live'.
--
-- IDEMPOTENCY:
--   Safe to re-run. The status column is added nullable, backfilled only
--   where NULL (so a re-run never force-starts a lobby league), then
--   constrained. RPCs use CREATE OR REPLACE.
--
-- Runs AFTER 001-005. Touches only `leagues` + its RPCs — does not alter
-- `league_members` and therefore leaves 005's column lockdown intact.
-- ════════════════════════════════════════════════════════════════════════════


-- ─── Status column ──────────────────────────────────────────────────────────
-- Added nullable first so the backfill can distinguish pre-existing rows
-- (NULL → running leagues that must not freeze → 'live') from future
-- inserts (default 'lobby'). A NOT-NULL-with-default add would have stamped
-- every existing row 'lobby' and frozen every running league.

alter table public.leagues add column if not exists status text;

update public.leagues set status = 'live' where status is null;

alter table public.leagues alter column status set default 'lobby';
alter table public.leagues alter column status set not null;

alter table public.leagues drop constraint if exists leagues_status_check;
alter table public.leagues
  add constraint leagues_status_check check (status in ('lobby', 'live'));


-- ─── start_league RPC ───────────────────────────────────────────────────────
-- Host-only. Flips a lobby league to 'live' and stamps start_at = now().
-- The configured duration is preserved by shifting end_at by the same delta
-- (the SET expressions read the row's pre-update values), so starting early
-- or late doesn't change how long the season runs.

create or replace function public.start_league(p_league_id uuid)
returns public.leagues
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.leagues;
begin
  if v_uid is null then
    raise exception 'auth.uid() is null — must be signed in';
  end if;

  select * into v_row from public.leagues where id = p_league_id limit 1;

  if v_row.id is null then
    raise exception 'No league with id %', p_league_id;
  end if;
  if v_row.created_by <> v_uid then
    raise exception 'Only the league host can start the season';
  end if;
  if v_row.status <> 'lobby' then
    raise exception 'This league has already started';
  end if;

  update public.leagues
    set status   = 'live',
        end_at   = now() + (end_at - start_at),
        start_at = now()
    where id = p_league_id
    returning * into v_row;

  return v_row;
end;
$$;

grant execute on function public.start_league to authenticated;


-- ─── join_league_by_invite_code (tightened) ─────────────────────────────────
-- OSM model: the roster locks when the host starts the season. A league in
-- 'lobby' (or scheduled but not yet started) still accepts joins; a live
-- league whose start moment has passed rejects them.

create or replace function public.join_league_by_invite_code(
  p_code         text,
  p_display_name text
) returns public.leagues
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.leagues;
begin
  if v_uid is null then
    raise exception 'auth.uid() is null — must be signed in';
  end if;

  select * into v_row
    from public.leagues
    where invite_code = upper(p_code)
    limit 1;

  if v_row.id is null then
    raise exception 'No league with invite code %', p_code;
  end if;

  if v_row.status = 'live' and v_row.start_at <= now() then
    raise exception 'This league has already started — its roster is locked.';
  end if;

  insert into public.league_members
    (league_id, user_id, display_name)
  values
    (v_row.id, v_uid, coalesce(p_display_name, 'Trader'))
  on conflict (league_id, user_id) do nothing;

  return v_row;
end;
$$;

grant execute on function public.join_league_by_invite_code to authenticated;


-- ─── lookup_league_by_invite_code (adds status + start_at) ──────────────────
-- The join preview needs to know whether a league has already started so the
-- UI can show a "roster locked" state instead of a dead Join button.

create or replace function public.lookup_league_by_invite_code(p_code text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id',            l.id,
    'name',          l.name,
    'config',        l.config,
    'format',        l.format,
    'duration_days', l.duration_days,
    'status',        l.status,
    'start_at',      l.start_at,
    'end_at',        l.end_at,
    'privacy',       l.privacy,
    'sponsor',       l.sponsor,
    'member_count',  (select count(*) from public.league_members lm where lm.league_id = l.id)
  )
  from public.leagues l
  where l.invite_code = upper(p_code)
  limit 1;
$$;

grant execute on function public.lookup_league_by_invite_code to authenticated;


-- ─── Done ───────────────────────────────────────────────────────────────────
-- After this file runs:
--   • leagues.status exists ('lobby' default; existing rows backfilled 'live')
--   • start_league(p_league_id) is callable by the host to begin a season
--   • join_league_by_invite_code rejects joins after a live start
--   • lookup_league_by_invite_code surfaces status + start_at for previews
-- ════════════════════════════════════════════════════════════════════════════
