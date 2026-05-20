-- ════════════════════════════════════════════════════════════════════════════
-- COmodex — Online v2 · multiplayer wiring for the local-only features
-- ════════════════════════════════════════════════════════════════════════════
--
-- WHAT THIS FILE IS:
--   The DB substrate that turns the v1 local-only Online features
--   (chat messages, draft picks, peer trades, shared portfolios, cup
--   brackets, society aggregation, fee-waiver bookkeeping) into real
--   multiplayer state. Run this AFTER 001-003.
--
-- HOW TO RUN IT:
--   1. Supabase dashboard → SQL Editor → New query
--   2. Paste this entire file. Run.
--   3. Verify in Table Editor: league_messages, league_drafts,
--      league_trade_proposals, shared_portfolios, cup_brackets,
--      society_scores tables exist.
--
-- IDEMPOTENCY:
--   Safe to re-run. CREATE IF NOT EXISTS + DROP POLICY + CREATE POLICY.
--
-- ════════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ─── F4: League chat messages ───────────────────────────────────────────────
create table if not exists public.league_messages (
  id           uuid primary key default gen_random_uuid(),
  league_id    uuid references public.leagues(id) on delete cascade not null,
  user_id      uuid references auth.users on delete cascade not null,
  author_name  text not null,
  body         text not null check (length(body) <= 1000),
  created_at   timestamptz not null default now()
);
create index if not exists league_messages_league_idx
  on public.league_messages (league_id, created_at desc);

-- ─── F13: Pre-season draft picks ────────────────────────────────────────────
create table if not exists public.league_drafts (
  id           uuid primary key default gen_random_uuid(),
  league_id    uuid references public.leagues(id) on delete cascade not null,
  user_id      uuid references auth.users on delete cascade not null,
  picks        jsonb not null,            -- [{ commodity_id, pick_order }]
  picked_at    timestamptz not null default now(),
  unique (league_id, user_id)
);

-- ─── F14: Peer trade proposals ──────────────────────────────────────────────
create table if not exists public.league_trade_proposals (
  id            uuid primary key default gen_random_uuid(),
  league_id     uuid references public.leagues(id) on delete cascade not null,
  proposer_id   uuid references auth.users on delete cascade not null,
  target_id     uuid references auth.users on delete cascade not null,
  offer         jsonb,                    -- { commodity_id, size } you're giving
  ask           jsonb,                    -- { commodity_id, size } you want
  note          text check (length(note) <= 280),
  status        text not null default 'pending'
                  check (status in ('pending', 'accepted', 'rejected', 'expired')),
  created_at    timestamptz not null default now(),
  resolved_at   timestamptz
);
create index if not exists trade_proposals_target_idx
  on public.league_trade_proposals (target_id, status);

-- ─── F18: Shared portfolios (pair entries) ──────────────────────────────────
create table if not exists public.shared_portfolios (
  id           uuid primary key default gen_random_uuid(),
  league_id    uuid references public.leagues(id) on delete cascade not null,
  partner_a    uuid references auth.users on delete cascade not null,
  partner_b    uuid references auth.users on delete cascade not null,
  display_name text not null,
  equity       numeric default 50000,
  state        jsonb default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  unique (league_id, partner_a, partner_b)
);

-- ─── F6: Cup brackets ───────────────────────────────────────────────────────
create table if not exists public.cup_brackets (
  id            uuid primary key default gen_random_uuid(),
  cup_year      int not null,
  society_id    text not null,                -- e.g. 'exeter'
  round         int not null,                 -- 1..8 (round of 256 down)
  match_index   int not null,
  player_a      uuid references auth.users,
  player_b      uuid references auth.users,
  winner        uuid references auth.users,
  starts_at     timestamptz,
  ends_at       timestamptz,
  scores        jsonb,
  unique (cup_year, society_id, round, match_index)
);
create index if not exists cup_brackets_year_society
  on public.cup_brackets (cup_year, society_id);

-- ─── F23: Society aggregate scores ──────────────────────────────────────────
create table if not exists public.society_scores (
  id           uuid primary key default gen_random_uuid(),
  society_id   text not null,
  term         text not null,                 -- e.g. 'spring-2026'
  member_count int not null default 0,
  points       numeric not null default 0,
  updated_at   timestamptz not null default now(),
  unique (society_id, term)
);

-- ─── F9: Transfer-window fee waiver log ─────────────────────────────────────
-- Records every trade that benefited from the waiver, so the engine can
-- audit + the cinematic can show "saved X in fees".
create table if not exists public.league_fee_waivers (
  id           uuid primary key default gen_random_uuid(),
  league_id    uuid references public.leagues(id) on delete cascade not null,
  user_id      uuid references auth.users on delete cascade not null,
  saved        numeric not null,
  ts           timestamptz not null default now()
);

-- ─── RLS ────────────────────────────────────────────────────────────────────

alter table public.league_messages         enable row level security;
alter table public.league_drafts           enable row level security;
alter table public.league_trade_proposals  enable row level security;
alter table public.shared_portfolios       enable row level security;
alter table public.cup_brackets            enable row level security;
alter table public.society_scores          enable row level security;
alter table public.league_fee_waivers      enable row level security;

-- Grants (Supabase auto-grant occasionally misses these).
grant usage on schema public to anon, authenticated;
grant select, insert on public.league_messages         to authenticated;
grant select, insert, update on public.league_drafts   to authenticated;
grant select, insert, update on public.league_trade_proposals to authenticated;
grant select, insert, update on public.shared_portfolios      to authenticated;
grant select on public.cup_brackets                    to authenticated;
grant select on public.society_scores                  to anon, authenticated;
grant select, insert on public.league_fee_waivers      to authenticated;

-- Policies. League-scoped reads use the existing is_league_member helper
-- (introduced in 001) so we don't recurse.

drop policy if exists "chat_select_member"   on public.league_messages;
drop policy if exists "chat_insert_member"   on public.league_messages;
drop policy if exists "draft_rw_self"        on public.league_drafts;
drop policy if exists "trade_select_party"   on public.league_trade_proposals;
drop policy if exists "trade_insert_member"  on public.league_trade_proposals;
drop policy if exists "trade_update_target"  on public.league_trade_proposals;
drop policy if exists "shared_rw_party"      on public.shared_portfolios;
drop policy if exists "cup_public_read"      on public.cup_brackets;
drop policy if exists "society_public_read"  on public.society_scores;
drop policy if exists "waiver_self_rw"       on public.league_fee_waivers;

create policy "chat_select_member" on public.league_messages
  for select using (public.is_league_member(league_id));
create policy "chat_insert_member" on public.league_messages
  for insert with check (public.is_league_member(league_id) and user_id = auth.uid());

create policy "draft_rw_self" on public.league_drafts
  for all using (user_id = auth.uid())
  with check  (user_id = auth.uid() and public.is_league_member(league_id));

create policy "trade_select_party" on public.league_trade_proposals
  for select using (proposer_id = auth.uid() or target_id = auth.uid());
create policy "trade_insert_member" on public.league_trade_proposals
  for insert with check (proposer_id = auth.uid() and public.is_league_member(league_id));
create policy "trade_update_target" on public.league_trade_proposals
  for update using (target_id = auth.uid() or proposer_id = auth.uid());

create policy "shared_rw_party" on public.shared_portfolios
  for all using (partner_a = auth.uid() or partner_b = auth.uid())
  with check  ((partner_a = auth.uid() or partner_b = auth.uid()) and public.is_league_member(league_id));

create policy "cup_public_read" on public.cup_brackets
  for select using (true);
create policy "society_public_read" on public.society_scores
  for select using (true);

create policy "waiver_self_rw" on public.league_fee_waivers
  for all using (user_id = auth.uid())
  with check  (user_id = auth.uid() and public.is_league_member(league_id));

-- ─── Realtime publication ───────────────────────────────────────────────────
-- league_messages + league_trade_proposals need realtime so chat + trade
-- proposals push updates instantly. Re-running is safe (idempotent in Supabase).
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'league_messages') then
    alter publication supabase_realtime add table public.league_messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'league_trade_proposals') then
    alter publication supabase_realtime add table public.league_trade_proposals;
  end if;
exception when others then
  raise notice 'realtime publication add skipped (likely permissions): %', sqlerrm;
end $$;

-- ════════════════════════════════════════════════════════════════════════════
-- Done. Next step: the UI components that currently read/write localStorage
-- (LeagueChat, LeagueDraft, LeagueMidSeasonTrade, SharedPortfolioInvite,
-- ExeterCupView, TopSocietiesView) will be swapped for Supabase queries in
-- a follow-up engineering pass. The UI shapes already match these tables.
-- ════════════════════════════════════════════════════════════════════════════
