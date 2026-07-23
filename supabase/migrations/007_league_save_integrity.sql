-- ════════════════════════════════════════════════════════════════════════════
-- COmodex — league save integrity + social-table hardening
-- ════════════════════════════════════════════════════════════════════════════
--
-- WHAT THIS FILE IS:
--   Two data-integrity fixes from the 2026-07-23 expert audit
--   (docs/reviews/EXPERT_REPORT_2026-07-23.md), remediation S6 + S7:
--
--   S6 — league saves were last-write-wins. saveMyLeagueState did a plain
--        UPDATE with no concurrency control, so two open tabs (or a phone +
--        laptop) silently clobbered each other's trades. This adds a
--        `revision` column to league_members so the client can do an atomic
--        compare-and-set: an UPDATE guarded by `.eq('revision', expected)`
--        that touches zero rows when someone else's save landed first, letting
--        the client re-fetch and resync instead of overwriting. The matching
--        client change lives in leagueGameApi.js (saveMyLeagueState) and
--        LeagueGameView.jsx (revisionRef through the debounced save effect).
--
--   S7 — the v2 social tables (004_online_v2.sql) trust client-authored
--        identity. This closes three gaps WITHOUT editing 004:
--          • league_messages.author_name was written straight from the client
--            payload — a BEFORE INSERT trigger now overwrites it with the
--            sender's real league_members.display_name.
--          • league_trade_proposals had an UPDATE policy with USING but no
--            WITH CHECK and no immutability guard — a party could rewrite the
--            offer/ask/parties, not just accept/reject. A BEFORE UPDATE trigger
--            now pins every field except status/resolved_at and restricts the
--            status transition; the policy gains a WITH CHECK for defence in
--            depth.
--          • shared_portfolios only checked that the caller was a league
--            member — the *other* named partner could be anyone, or the same
--            user twice. The insert policy now requires both partners to be
--            members of that league and to be distinct users.
--
-- HOW TO RUN IT:
--   1. Supabase dashboard → SQL Editor → New query
--   2. Paste this entire file. Run.
--   3. Verify: league_members has a `revision` column defaulting to 0;
--      league_messages / league_trade_proposals have BEFORE triggers;
--      shared_portfolios has a "shared_insert_pair" policy.
--
-- IDEMPOTENCY:
--   Safe to re-run. `add column if not exists`, `create or replace function`,
--   `drop trigger if exists` + `create trigger`, `drop policy if exists` +
--   `create policy`.
--
-- Runs AFTER 001-006. Depends on 004's social tables and 005's column
-- lockdown (it re-grants the one extra column S6 needs). Leaves 006's lobby
-- system untouched.
-- ════════════════════════════════════════════════════════════════════════════


-- ════════════════════════════════════════════════════════════════════════════
-- S6 · Optimistic-concurrency revision on league_members
-- ════════════════════════════════════════════════════════════════════════════

-- Added with a default so every existing row starts at revision 0 and the
-- NOT NULL default keeps future inserts (via join_league_by_invite_code /
-- create_league_with_member, which don't name this column) valid.
alter table public.league_members
  add column if not exists revision integer not null default 0;

-- 005_league_members_lockdown revoked the blanket UPDATE grant and re-granted
-- only (state, equity). The compare-and-set write also bumps `revision`, so
-- the client needs column-level UPDATE on it. (state, equity from 005 remain
-- granted; this is purely additive.)
grant update (revision) on public.league_members to authenticated;


-- ════════════════════════════════════════════════════════════════════════════
-- S7 · Harden the 004 social tables (do NOT edit 004 itself)
-- ════════════════════════════════════════════════════════════════════════════

-- ─── Helper: is a *specific* user a member of a league? ─────────────────────
-- is_league_member(league_id) (from 001) only ever checks auth.uid(). The
-- shared-portfolio insert check needs to vouch for the OTHER named partner,
-- so we need a two-argument variant. SECURITY DEFINER + stable, same shape as
-- is_league_member, so RLS policies can call it without recursing.
create or replace function public.is_user_league_member(
  p_league_id uuid,
  p_user_id   uuid
) returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.league_members
    where league_id = p_league_id and user_id = p_user_id
  );
$$;

grant execute on function public.is_user_league_member to authenticated;


-- ─── S7.1 · Chat author_name is derived server-side ─────────────────────────
-- The client could set league_messages.author_name to any string (spoofing
-- another player). Overwrite it on insert with the sender's real display name
-- for this league. new.user_id is trustworthy: the chat_insert_member policy
-- (004) already requires user_id = auth.uid(). Falls back to 'Trader' if no
-- membership row is found (shouldn't happen given the insert policy).
create or replace function public.set_chat_author_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  select display_name into v_name
    from public.league_members
    where league_id = new.league_id and user_id = new.user_id
    limit 1;

  new.author_name := coalesce(v_name, 'Trader');
  return new;
end;
$$;

drop trigger if exists chat_author_name on public.league_messages;
create trigger chat_author_name
  before insert on public.league_messages
  for each row
  execute function public.set_chat_author_name();


-- ─── S7.2 · Trade proposals: only status may transition ─────────────────────
-- 004's trade_update_target policy had a USING clause but no WITH CHECK, and
-- nothing pinned the immutable fields. A party could UPDATE the row to rewrite
-- offer/ask or even the counterparties. A BEFORE UPDATE trigger is the robust
-- fix because it can compare OLD vs NEW (a WITH CHECK sees only the post-update
-- row and can't tell what changed). The policy still gets a WITH CHECK as a
-- second line of defence.
create or replace function public.enforce_trade_proposal_transition()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Identity + terms are frozen at creation; only the resolution can move.
  if new.league_id   is distinct from old.league_id
  or new.proposer_id is distinct from old.proposer_id
  or new.target_id   is distinct from old.target_id
  or new.offer       is distinct from old.offer
  or new.ask         is distinct from old.ask
  or new.note        is distinct from old.note
  or new.created_at  is distinct from old.created_at then
    raise exception 'Trade proposal terms are immutable; only status may change.';
  end if;

  -- Only a still-pending proposal can transition, and only to a resolution.
  if old.status <> 'pending' then
    raise exception 'Trade proposal already resolved (status=%).', old.status;
  end if;
  if new.status not in ('accepted', 'rejected', 'expired') then
    raise exception 'Illegal trade proposal status transition to %.', new.status;
  end if;

  -- Accepting / rejecting is the counterparty's call. (Expiry may be set by
  -- either party, e.g. the proposer withdrawing.)
  if new.status in ('accepted', 'rejected') and auth.uid() <> old.target_id then
    raise exception 'Only the counterparty may accept or reject this proposal.';
  end if;

  if new.resolved_at is null then
    new.resolved_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists trade_proposal_transition on public.league_trade_proposals;
create trigger trade_proposal_transition
  before update on public.league_trade_proposals
  for each row
  execute function public.enforce_trade_proposal_transition();

-- Re-create the policy WITH CHECK. Trigger above does the heavy lifting; this
-- rejects the obvious cases (non-party, nonsense status) before the trigger
-- even runs.
drop policy if exists "trade_update_target" on public.league_trade_proposals;
create policy "trade_update_target" on public.league_trade_proposals
  for update
  using (target_id = auth.uid() or proposer_id = auth.uid())
  with check (
    (target_id = auth.uid() or proposer_id = auth.uid())
    and status in ('pending', 'accepted', 'rejected', 'expired')
  );


-- ─── S7.3 · Shared portfolios: both partners must be real, distinct members ──
-- 004's shared_rw_party (FOR ALL) only checked that the CALLER was a league
-- member — the other named partner_b could be any user id, or a duplicate of
-- partner_a. Split it: reads/updates stay gated to the two parties, but INSERT
-- now requires both partners to be members of the league and to be different
-- users. (004 grants select/insert/update, no delete, so no delete policy is
-- needed.)
drop policy if exists "shared_rw_party" on public.shared_portfolios;

create policy "shared_select_party" on public.shared_portfolios
  for select
  using (partner_a = auth.uid() or partner_b = auth.uid());

create policy "shared_update_party" on public.shared_portfolios
  for update
  using (partner_a = auth.uid() or partner_b = auth.uid())
  with check (partner_a = auth.uid() or partner_b = auth.uid());

create policy "shared_insert_pair" on public.shared_portfolios
  for insert
  with check (
    (partner_a = auth.uid() or partner_b = auth.uid())
    and partner_a <> partner_b
    and public.is_user_league_member(league_id, partner_a)
    and public.is_user_league_member(league_id, partner_b)
  );


-- ─── Done ───────────────────────────────────────────────────────────────────
-- After this file runs:
--   • league_members.revision exists (default 0); the client can compare-and-
--     set on it (grant update (revision) is in place alongside 005's state/
--     equity grant).
--   • league_messages.author_name is always the sender's real display name.
--   • league_trade_proposals can only move pending → accepted/rejected/expired,
--     with terms frozen and accept/reject limited to the counterparty.
--   • shared_portfolios inserts require two distinct, real league members.
-- ════════════════════════════════════════════════════════════════════════════
