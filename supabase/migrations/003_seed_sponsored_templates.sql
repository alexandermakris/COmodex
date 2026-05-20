-- ════════════════════════════════════════════════════════════════════════════
-- COmodex — Online Phase 6-6 · Seed sponsored_templates
-- ════════════════════════════════════════════════════════════════════════════
--
-- WHAT THIS FILE IS:
--   Inserts the first three "Featured" competitions (the v1 curator is the
--   Exeter CTS Committee — the realest possible sponsor at launch). Real
--   corporate brands come post-v1.1 via a separate legal/partnerships track.
--
-- HOW TO RUN IT:
--   1. Open https://supabase.com/dashboard → COmodex project.
--   2. SQL Editor → New query.
--   3. Paste everything in this file. Run.
--   4. Verify in Table Editor → sponsored_templates: 3 rows.
--
-- IDEMPOTENCY:
--   Safe to re-run. Uses fixed UUIDs + ON CONFLICT DO UPDATE so re-runs
--   refresh the blurb / cadence rather than duplicating rows.
--
-- ════════════════════════════════════════════════════════════════════════════

insert into public.sponsored_templates (id, sponsor, config, cadence, next_run_at)
values
  (
    '00000000-0000-0000-0000-00000000c151',
    jsonb_build_object(
      'name',       'Exeter CTS Committee',
      'logo_text',  'CTS',
      'accent',     '#C8A84B'
    ),
    jsonb_build_object(
      'slug',           'exeter-cts-society-sunday',
      'name',           'Exeter CTS · Society Sunday',
      'blurb',          'Open to every member of the Exeter Commodity Trading Society. Trade through Sunday — top 3 get the next term''s society dues covered.',
      'prize',          'Term dues covered · top 3',
      'format',         'standard',
      'duration_days', 1,
      'starting_cash', 50000,
      'cap',           200,
      'commodities',   jsonb_build_array('CRUDE','BRENT','GOLD','SILVER','COPPER','WHEAT','CORN','NATGAS'),
      'era',           'pandemic',
      'modifiers',     jsonb_build_array()
    ),
    'weekly',
    null
  ),
  (
    '00000000-0000-0000-0000-00000000c152',
    jsonb_build_object(
      'name',       'Exeter CTS Committee',
      'logo_text',  'CTS',
      'accent',     '#C8A84B'
    ),
    jsonb_build_object(
      'slug',           'exeter-cup-volatility-week',
      'name',           'Exeter Cup · Volatility Week',
      'blurb',          'The annual society week-long contest. Survive volatility, ride the prints. Winner gets their name on the cup and on the committee''s LinkedIn.',
      'prize',          'Exeter Cup + committee LinkedIn post',
      'format',         'lms',
      'duration_days', 7,
      'starting_cash', 50000,
      'cap',           200,
      'commodities',   jsonb_build_array('CRUDE','BRENT','NATGAS','GOLD','SILVER','COPPER','WHEAT','CORN','SOYBEANS','COCOA','COFFEE','SUGAR'),
      'era',           'stagflation',
      'modifiers',     jsonb_build_array('fast_markets')
    ),
    'monthly',
    null
  ),
  (
    '00000000-0000-0000-0000-00000000c153',
    jsonb_build_object(
      'name',       'Exeter CTS Committee',
      'logo_text',  'CTS',
      'accent',     '#C8A84B'
    ),
    jsonb_build_object(
      'slug',           'exeter-cts-speedrun-friday',
      'name',           'Exeter CTS · Speedrun Friday',
      'blurb',          'Race from $50k to $100k in one trading day. Fastest committee-verified trader gets featured in the society newsletter.',
      'prize',          'Newsletter feature · 200+ readers',
      'format',         'speedrun',
      'duration_days', 1,
      'starting_cash', 50000,
      'cap',           100,
      'commodities',   jsonb_build_array('CRUDE','BRENT','NATGAS','GASOLINE','GOLD','SILVER','COPPER'),
      'era',           'shale-boom',
      'modifiers',     jsonb_build_array('fast_markets')
    ),
    'weekly',
    null
  )
on conflict (id) do update set
  sponsor     = excluded.sponsor,
  config      = excluded.config,
  cadence     = excluded.cadence,
  next_run_at = excluded.next_run_at;
