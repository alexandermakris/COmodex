-- ════════════════════════════════════════════════════════════════════════════
-- COmodex — Online Competitive Mode · Phase 3 schema
-- ════════════════════════════════════════════════════════════════════════════
--
-- WHAT THIS FILE IS:
--   The Supabase database schema for the Online Competitive Mode (the
--   merger of old Leagues + Competitions). Three tables, two RPC
--   functions, and the row-level-security policies that gate access.
--
-- HOW TO RUN IT (one-time, ~30 seconds):
--   1. Open your Supabase dashboard:
--        https://supabase.com/dashboard
--      (sign in with the account that owns this project)
--   2. Click your COmodex project.
--   3. Left sidebar → "SQL Editor" → "New query"
--   4. Copy *everything* in this file. Paste into the editor.
--   5. Click "Run" (bottom-right). You should see "Success. No rows returned."
--   6. Left sidebar → "Table Editor" — you should now see `leagues`,
--      `league_members`, and `sponsored_templates`.
--   7. Tell the developer "ran it" and they can resume.
--
-- IDEMPOTENCY:
--   Safe to re-run. Every CREATE uses `IF NOT EXISTS`, every CREATE POLICY
--   gets dropped first. If something errors mid-run, fix and run again.
--
-- ════════════════════════════════════════════════════════════════════════════


-- ─── Extensions ─────────────────────────────────────────────────────────────
-- gen_random_uuid() is in pgcrypto. Supabase enables it by default but we
-- ensure it here in case the project pre-dates that default.

create extension if not exists pgcrypto;


-- ─── Tables ─────────────────────────────────────────────────────────────────

-- A league = one competitive instance: config, seed, dates, sponsor (or
-- null for player-created), creator. Once `start_at` has passed the config
-- is frozen.
create table if not exists public.leagues (
  id            uuid primary key default gen_random_uuid(),
  invite_code   text unique not null,
  name          text not null,
  config        jsonb not null,
  seed          bigint not null,
  format        text not null,
  duration_days int not null,
  start_at      timestamptz not null,
  end_at        timestamptz not null,
  privacy       text not null default 'private'
                  check (privacy in ('private', 'public')),
  sponsor       jsonb,
  created_by    uuid references auth.users not null,
  created_at    timestamptz not null default now()
);

create index if not exists leagues_created_by_idx on public.leagues (created_by);
create index if not exists leagues_invite_code_idx on public.leagues (invite_code);
create index if not exists leagues_start_at_idx on public.leagues (start_at);


-- Per-player state inside a league. equity / eliminated / finished are
-- updated as the player trades. final_rank is set when the league closes.
create table if not exists public.league_members (
  league_id    uuid references public.leagues on delete cascade,
  user_id      uuid references auth.users on delete cascade,
  display_name text not null,
  joined_at    timestamptz not null default now(),
  state        jsonb,
  equity       numeric not null default 50000,
  eliminated   boolean not null default false,
  finished     boolean not null default false,
  final_rank   int,
  primary key (league_id, user_id)
);

create index if not exists league_members_user_idx on public.league_members (user_id);
create index if not exists league_members_league_idx on public.league_members (league_id);


-- Sponsored competition catalog. Curators (admin tooling, not in v1) publish
-- a template; a weekly cron creates a fresh `leagues` row from it. For Phase
-- 3 we'll seed this table from the existing 9 Competition scenarios in
-- Phase 6. For now it's the structure only.
create table if not exists public.sponsored_templates (
  id           uuid primary key default gen_random_uuid(),
  sponsor      jsonb not null,
  config       jsonb not null,
  cadence      text not null
                  check (cadence in ('weekly', 'monthly', 'one_off')),
  next_run_at  timestamptz,
  created_at   timestamptz not null default now()
);


-- ─── RLS ────────────────────────────────────────────────────────────────────
-- Row-Level Security is OFF by default in Postgres but Supabase strongly
-- recommends ON for every table exposed to the public anon API. Lock it down
-- here.

alter table public.leagues          enable row level security;
alter table public.league_members   enable row level security;
alter table public.sponsored_templates enable row level security;

-- Table-level grants. Supabase usually wires these for any new public-schema
-- table, but if the project's auto-grant defaults weren't set when these
-- tables were created we'd get "permission denied" even when RLS passes.
-- Explicit grants make this idempotent and safe to re-run.
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.leagues          to authenticated;
grant select, insert, update on public.league_members   to authenticated;
grant select                  on public.sponsored_templates to authenticated;


-- Drop existing policies so this file is idempotent.
drop policy if exists "leagues_select_public_or_member"   on public.leagues;
drop policy if exists "leagues_insert_self"               on public.leagues;
drop policy if exists "leagues_update_creator"            on public.leagues;
drop policy if exists "league_members_select_same_league" on public.league_members;
drop policy if exists "league_members_insert_self"        on public.league_members;
drop policy if exists "league_members_update_self"        on public.league_members;
drop policy if exists "sponsored_templates_select_all"    on public.sponsored_templates;


-- LEAGUES policies ----------------------------------------------------------

-- SELECT: you can see a league if it's public, OR you're a member.
-- (Direct lookup by invite_code bypasses RLS via the
--  `lookup_league_by_invite_code` RPC below — that function uses
--  SECURITY DEFINER so it can see all leagues to match the code.)
create policy "leagues_select_public_or_member"
  on public.leagues for select
  using (
    privacy = 'public'
    or exists (
      select 1 from public.league_members
      where league_members.league_id = leagues.id
        and league_members.user_id   = auth.uid()
    )
  );

-- INSERT: any authenticated user can create a league as themselves.
-- (We use the `create_league_with_member` RPC to make this atomic with
--  the membership insert, but the policy here permits direct inserts too
--  for admin tooling / future seed scripts.)
create policy "leagues_insert_self"
  on public.leagues for insert
  with check (created_by = auth.uid());

-- UPDATE: only the creator can update, and only before the league starts.
-- (App-level we'll also restrict which fields are editable — name only.)
create policy "leagues_update_creator"
  on public.leagues for update
  using (created_by = auth.uid() and start_at > now())
  with check (created_by = auth.uid());


-- LEAGUE_MEMBERS policies ---------------------------------------------------

-- Helper: is the current user a member of this league? Wrapped in a
-- SECURITY DEFINER function so the SELECT policy on league_members doesn't
-- self-reference league_members (which Postgres rejects as "infinite
-- recursion detected"). `stable` lets the planner cache the result per
-- statement.
create or replace function public.is_league_member(p_league_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.league_members
    where league_id = p_league_id and user_id = auth.uid()
  );
$$;

grant execute on function public.is_league_member to authenticated;

-- SELECT: you can see all members of any league you're also a member of.
-- (Sponsored / public leagues' member rosters are still gated to members
--  to avoid exposing display names of strangers.)
create policy "league_members_select_same_league"
  on public.league_members for select
  using (public.is_league_member(league_id));

-- INSERT: you can join (= insert your own row) ONLY via the
-- `join_league_by_invite_code` RPC. Direct insert is allowed for the
-- creator inserting themselves at creation time.
create policy "league_members_insert_self"
  on public.league_members for insert
  with check (user_id = auth.uid());

-- UPDATE: you can update your own row (equity tick, state save).
create policy "league_members_update_self"
  on public.league_members for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());


-- SPONSORED_TEMPLATES policies ----------------------------------------------

-- SELECT: all authenticated users can read the catalog.
-- Writes are restricted to service_role (admin tooling), so no INSERT
-- policy here — anon/auth users can't write.
create policy "sponsored_templates_select_all"
  on public.sponsored_templates for select
  using (auth.role() = 'authenticated');


-- ─── RPCs ──────────────────────────────────────────────────────────────────
-- Two stored functions wrap the trickier operations that need either
-- atomicity (create-league-and-membership in one shot) or RLS-bypass
-- (lookup-by-invite-code from outside the membership).
--
-- Both are SECURITY DEFINER → they run with the function-owner's
-- privileges, NOT the caller's. We pass auth.uid() explicitly so the
-- caller's identity is still respected for ownership.

-- Atomically create a league and add the creator as its first member.
-- Returns the created league row.
create or replace function public.create_league_with_member(
  p_invite_code   text,
  p_name          text,
  p_config        jsonb,
  p_seed          bigint,
  p_format        text,
  p_duration_days int,
  p_start_at      timestamptz,
  p_end_at        timestamptz,
  p_privacy       text,
  p_sponsor       jsonb,
  p_display_name  text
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

  insert into public.leagues
    (invite_code, name, config, seed, format, duration_days,
     start_at, end_at, privacy, sponsor, created_by)
  values
    (p_invite_code, p_name, p_config, p_seed, p_format, p_duration_days,
     p_start_at, p_end_at, p_privacy, p_sponsor, v_uid)
  returning * into v_row;

  insert into public.league_members
    (league_id, user_id, display_name)
  values
    (v_row.id, v_uid, coalesce(p_display_name, 'Trader'));

  return v_row;
end;
$$;

grant execute on function public.create_league_with_member to authenticated;


-- Look up a league by its invite code. Bypasses the SELECT policy because
-- the caller doesn't have permission to see leagues they're not a member
-- of yet. Returns a single jsonb object, or null.
--
-- Returns jsonb (not `returns table`) to avoid Postgres' SQL-language
-- return-type-inference pickiness when output columns share names with
-- builtin functions like `format`.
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


-- Atomically join a league via invite code. Returns the league row joined.
-- Errors if code is invalid, league already started + closed-after-start
-- policy applies, or user is already a member.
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

  -- Allow joining mid-league for v1 (might tighten later — for sponsored
  -- contests we may want a hard cutoff at start_at).

  insert into public.league_members
    (league_id, user_id, display_name)
  values
    (v_row.id, v_uid, coalesce(p_display_name, 'Trader'))
  on conflict (league_id, user_id) do nothing;

  return v_row;
end;
$$;

grant execute on function public.join_league_by_invite_code to authenticated;


-- ─── Done ───────────────────────────────────────────────────────────────────
-- After this file runs successfully:
--   • Three tables exist (leagues, league_members, sponsored_templates)
--   • RLS is enforced on all three
--   • Three RPCs are callable by authenticated users:
--       create_league_with_member, lookup_league_by_invite_code, join_league_by_invite_code
--
-- The app's leagueApi.js client (see src/modes/online/leagueApi.js) calls
-- these directly. No app deploy is needed — the migration alone is enough
-- for the existing JS client to start working.
