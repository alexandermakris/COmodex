-- ════════════════════════════════════════════════════════════════════════════
-- COmodex — league_members column lockdown (security fix)
-- ════════════════════════════════════════════════════════════════════════════
--
-- WHAT THIS FIXES:
--   001_online_leagues.sql's league_members RLS policies only check
--   `user_id = auth.uid()` on INSERT and UPDATE. The policy comments claim
--   joins go "ONLY via the join_league_by_invite_code RPC", but nothing in
--   the policy actually enforces that — any authenticated user can call the
--   Supabase client directly (e.g. from browser devtools) and:
--     • INSERT a league_members row for any known league_id with an
--       arbitrary starting `equity`, or a fabricated `state`.
--     • UPDATE their own row's `equity`, `eliminated`, `finished`, or
--       `final_rank` to any value — these are meant to reflect real trading
--       performance and league outcomes, not client-chosen numbers.
--   This breaks any leaderboard or prize built on this table.
--
-- WHAT THIS DOES NOT FIX:
--   True server-authoritative equity — recomputing equity from a verified
--   trade log against real price history, server-side — is a larger feature
--   (already tracked separately as "server-authoritative pricing / anti-
--   cheat" for later). This migration is the achievable, safe hardening
--   available without that: it restricts *which columns* a raw client
--   write can touch, and bounds `equity` to a sane multiple of the league's
--   starting cash so an obviously-fabricated number is rejected outright.
--   A determined cheater who stays within that bound and only touches
--   `state`/`equity` can still submit a self-favourable number — closing
--   that fully requires the deferred server-side replay.
--
-- HOW TO RUN IT: same as 001 — Supabase dashboard → SQL Editor → paste →
-- Run. Safe to re-run (every statement is idempotent).
--
-- ════════════════════════════════════════════════════════════════════════════


-- ─── Column-level grants ────────────────────────────────────────────────────
-- Revoke the blanket table-level INSERT/UPDATE from 001 and re-grant only
-- the specific columns each write path actually needs. RLS policies still
-- apply on top of this — a grant says "these columns are touchable at all",
-- the policy says "only for your own row". Both must pass.

revoke insert, update on public.league_members from authenticated;

-- INSERT: joining a league only ever needs to set who's joining and what
-- they're called. equity/state/eliminated/finished/final_rank fall back to
-- their table defaults (equity defaults to 50000) no matter what a raw
-- client tries to send — matching exactly what join_league_by_invite_code
-- and create_league_with_member already insert today, so this doesn't
-- change legitimate behaviour at all.
grant insert (league_id, user_id, display_name) on public.league_members to authenticated;

-- UPDATE: the live desk needs to save its trade state and current equity
-- (leagueGameApi.js saveMyLeagueState — the only UPDATE call site in the
-- app). eliminated/finished/final_rank are league-outcome fields; those
-- should only ever be set by a trusted server path (a future "finalize
-- league" RPC), never directly by the player whose outcome they describe.
grant update (state, equity) on public.league_members to authenticated;


-- ─── Sanity bound on equity ─────────────────────────────────────────────────
-- A trigger, not a CHECK constraint, because the bound depends on the
-- league's configured starting cash (leagues.config->>'starting_cash'),
-- which a row-local CHECK can't see. Generous ceiling (50x starting cash)
-- so it never blocks a real, if extraordinary, trading result — it exists
-- to reject an obviously-fabricated number, not to model realistic P&L.

create or replace function public.enforce_league_member_equity_bound()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_starting_cash numeric;
begin
  select coalesce((l.config->>'starting_cash')::numeric, 50000)
    into v_starting_cash
    from public.leagues l
    where l.id = new.league_id;

  if v_starting_cash is null then
    v_starting_cash := 50000;
  end if;

  if new.equity is null or new.equity < 0 or new.equity > v_starting_cash * 50 then
    raise exception 'league_members.equity out of bounds (got %, league starting cash %)',
      new.equity, v_starting_cash;
  end if;

  return new;
end;
$$;

drop trigger if exists league_members_equity_bound on public.league_members;
create trigger league_members_equity_bound
  before insert or update on public.league_members
  for each row
  execute function public.enforce_league_member_equity_bound();


-- ─── Done ───────────────────────────────────────────────────────────────────
-- After this file runs successfully:
--   • Direct INSERT/UPDATE from the client can no longer touch eliminated,
--     finished, or final_rank on league_members at all — only a future
--     trusted RPC (running as the function owner) can set those.
--   • Direct INSERT can no longer set a custom starting equity — every
--     join lands on the table default, same as the RPCs already produce.
--   • equity is bounded to a sane multiple of the league's starting cash on
--     every write, catching the "set equity to 999999999" class of exploit.
--   • saveMyLeagueState (src/modes/online/leagueGameApi.js) is unaffected —
--     it only ever writes state + equity, exactly what's still granted.
-- ════════════════════════════════════════════════════════════════════════════
