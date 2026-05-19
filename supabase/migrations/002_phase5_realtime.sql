-- ════════════════════════════════════════════════════════════════════════════
-- COmodex — Online Competitive Mode · Phase 5 schema patch
-- ════════════════════════════════════════════════════════════════════════════
--
-- WHAT THIS ADDS:
--   Enables Supabase Realtime broadcasts on the league_members table so
--   that clients in the same league can subscribe to live equity updates
--   as their friends trade.
--
-- HOW TO RUN (one-time, ~5 seconds):
--   1. Supabase dashboard → SQL Editor → New query
--   2. Paste this whole file. Click Run.
--   3. You should see "Success. No rows returned."
--
-- IDEMPOTENT: safe to re-run. The `add table` errors out if already added,
-- but we wrap it in a DO block so re-runs are silent.
-- ════════════════════════════════════════════════════════════════════════════

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'league_members'
  ) then
    alter publication supabase_realtime add table public.league_members;
  end if;
end $$;
