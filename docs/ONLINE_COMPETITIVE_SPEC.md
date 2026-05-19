# Online Competitive Mode — spec

**Status:** v0 draft, awaiting operator review.
**Author:** builder, 2026-05-19.
**Replaces:** today's `Competitions` mode and the Leagues entry inside
`CareerHub`. Both are absorbed.

---

## What we're doing

Today the app has three competitive surfaces:

1. **Leagues** — OSM-style private leagues with friends, scored over a
   season. Lives inside Career Mode via `CareerHub → onLeagues`.
2. **Competitions** — short, themed contests (OPEC Week, All-In,
   Speedrun, etc.). Top-level menu entry. Uses simulated rivals.
3. **Career Mode** — solo career, the deep mode.

The product risk VISION.md flags ("each mode collapses into the others")
is real here: Leagues and Competitions both rely on simulated rivals and
leaderboards. They feel like one mode wearing two hats.

**The merge:** Leagues and Competitions become one surface,
**Online Competitive Mode**. Every competitive frame is a *league*. Some
leagues are private (you create one, friends join via invite code), some
are public sponsored contests (brand-backed weekly featured leagues with
real prizes). AI rivals are removed entirely — real players only.

Main menu becomes three doors:

```
Run a Firm   |   Career Mode   |   Online Competitive Mode
   (Tycoon)        (solo)         (the merged competitive surface)
```

## The Online Competitive Mode surface

Landing page has four regions:

| Region                  | What it is                                                   |
|-------------------------|--------------------------------------------------------------|
| **Your leagues** (cap 3) | Active leagues you're a member of. Cards with live position. Tap → enter that league's trading desk. |
| **Create league**       | Two paths: extensive configurator OR one-click randomize.    |
| **Join league**         | Enter an invite code. Preview config. Join.                  |
| **Sponsored competitions** | Brand-backed featured contests. Discoverable, public, real prizes. |

The 3-league cap is product-policy, not technical — keeps players focused
and forces a real decision to join a new one. (The same way Football
Manager caps active saves.)

## League configuration surface

Every league has a *config object*. Players can hand-craft it or roll one
randomly. The configurator covers:

**Market**
- Commodity set: which of the 30 commodities are tradable in this league
  (default: 5 majors; can pick from full roster or a group like "Energy
  only", "Soft commodities", "Metals trio")
- Era: which macro backdrop (random / Stagflation / GFC / Shale Boom /
  Pandemic / Green Transition — reuses `src/data/eras.js`)
- Modifiers: 0–3 active modifiers (Bear Market, Fast Markets, Low
  Liquidity, etc. — reuses `src/data/runModifiers.js`)

**Format**
- Standard (highest equity wins)
- All-In (one trade for the whole league)
- Last Man Standing (bottom % eliminated each cycle)
- Pairs (every long must be paired with a short)
- Inverse (lowest equity wins)
- Speedrun (first to hit target)
- *Or a fully custom scoring rule expressed declaratively.*

**Duration**
- 3 days (sprint), 7 days (week-long), 14 days, 30 days, season-long (90 days)
- Real-day-to-game-day mapping: 1:1 (date-locked) or compressed (one
  game-day per real-hour, etc.)

**Scoring**
- Final equity (standard)
- Highest weekly P&L
- Best Sharpe over the period
- Lowest max-drawdown (a "defensive trader" league)

**Stakes**
- Starting cash ($10k / $50k / $100k / $1M)
- Stop rule (none / margin call at -50% / bankruptcy below $0)

**Privacy**
- Private (invite code only)
- Friends-only (visible to your COmodex friends list — not in v1)
- Public (discoverable in a future "browse leagues" view, but capped to
  prevent spam)

**Twist** *(optional)*
- Mid-season shocks on/off (reuses `engine/leagueShocks.js`)
- MVP awards on/off (reuses `engine/leagueAwards.js`)
- Power Rankings published Friday (reuses `engine/leagueDigest.js`)

The **Randomize** button rolls a coherent combo — e.g. weights certain
combos as "fun" (Speedrun + Volatility Era + Energy-only + Fast Markets)
and avoids incoherent ones (All-In + 90-day duration = trivially bad).

## Sponsored competitions

A *Sponsored Competition* is a public league with:

- A real-world sponsor (Bloomberg, IG, ICE, a hedge fund, a uni society)
- A real-prize hook (cash / internship interview / branded swag / "real
  trading desk seat-for-a-day")
- Branded UI: sponsor name, logo on the league header, prize callout
- A fixed weekly cadence (e.g. every Monday a new sponsored league opens)
- Same league mechanics as a player-created one — it just lives in a
  different surface and is curated

For v1 (this build): we mock 2–3 fake sponsors (Bloomberg, IG, ICE) so the
surface is visible and clickable. Real sponsorships are a product/legal
conversation downstream — but the UI shouldn't block on that.

## Data model (Supabase, v1)

```sql
-- A league config + lifecycle
create table leagues (
  id           uuid primary key default gen_random_uuid(),
  invite_code  text unique not null,
  name         text not null,
  config       jsonb not null,         -- the full config object above
  seed         bigint not null,        -- so every member's market matches
  format       text not null,          -- 'standard' | 'all-in' | 'lms' | ...
  duration_days int not null,
  start_at     timestamptz not null,
  end_at       timestamptz not null,
  privacy      text not null,          -- 'private' | 'public'
  sponsor      jsonb,                  -- null for player-created
  created_by   uuid references auth.users not null,
  created_at   timestamptz default now()
);

-- Membership + per-player state
create table league_members (
  league_id    uuid references leagues on delete cascade,
  user_id      uuid references auth.users on delete cascade,
  display_name text not null,
  joined_at    timestamptz default now(),
  state        jsonb,                  -- the player's career snapshot
  equity       numeric not null default 50000,
  eliminated   boolean default false,
  finished     boolean default false,
  final_rank   int,
  primary key (league_id, user_id)
);

-- Sponsored competition catalog (separate from `leagues` so curators
-- can publish a sponsor template that auto-creates a fresh league each
-- week without manual data entry)
create table sponsored_templates (
  id           uuid primary key default gen_random_uuid(),
  sponsor      jsonb not null,         -- name, logo_url, blurb, prize
  config       jsonb not null,         -- same shape as leagues.config
  cadence      text not null,          -- 'weekly' | 'monthly'
  next_run_at  timestamptz
);
```

**RLS policies (sketch):**

- `leagues`: select if the user is a member OR if `privacy = 'public'`.
  Insert if the user is authenticated. Update only by `created_by` (and
  only certain fields — name, never config after start_at).
- `league_members`: select if the user is a member of the same league.
  Insert if the league is public or the user has the invite code.
- `sponsored_templates`: select for all authenticated users. Write
  restricted to a `service_role` (admin tooling, not in v1).

**Realtime:** subscribe to `league_members` changes in your active
leagues. New equity values push to all members' leaderboards.

## Route map

```
/                            → MainMenu (3 doors)
  → Run a Firm               → existing TycoonMode (no change)
  → Career Mode              → existing CareerHub minus Leagues door
  → Online Competitive Mode  → new
       /your-leagues          → list of cards, tap to enter
       /create                → two-path creator (extensive | random)
       /join                  → invite code form
       /sponsored             → curated featured grid
       /:leagueId             → league trading desk
            ← reuses CompetitionDesk under the hood
            ← reuses ScenarioBanner-style format banner
       /:leagueId/end         → end screen (reuses CompetitionEnd shape)
```

## What's deprecated / repurposed

- `src/modes/competitions/CompetitionsMode.jsx` — **deprecated.** The 9
  scenarios become *sponsored_templates* seed data.
- `src/modes/competitions/CompetitionList.jsx` — **deprecated.** Replaced
  by the new `OnlineCompetitiveMode` landing page.
- `src/modes/competitions/competitionState.js` — `simulatedEntrantEquities`
  and `competitionLeaderboard` (the AI rival generator) are **removed.**
  Real members come from Supabase.
- `src/modes/competitions/CompetitionDesk.jsx` — **kept and renamed** to
  `src/modes/online/TradingDesk.jsx`. It already does the right thing.
- `src/modes/competitions/CompetitionGameView.jsx` — **kept and renamed**.
  Its format-middleware and time-travel handling are league-agnostic.
- `src/modes/competitions/CompetitionEnd.jsx` — **kept and renamed**.
  Leaderboard now reads from `league_members` instead of the rival
  generator.
- `src/modes/leagues/*` — **partially absorbed.** Themes, mid-season
  shocks, MVP awards (`engine/leagueAwards.js`,
  `engine/leagueShocks.js`, `engine/leagueDigest.js`,
  `engine/leagueThemes.js`) become optional twist toggles on the league
  config. `LeaguesMode.jsx` / `LeagueHub.jsx` / `LeagueSetup.jsx` /
  `LeagueJoin.jsx` etc. — all **deprecated**, replaced by the new
  Online Competitive Mode flow.
- `src/components/CareerHub.jsx` — Leagues door **removed.** Solo Career
  stays. (Career still gets to import shared bits from the old leagues
  engine if it wants narrative flavor.)

## Phased rollout

This is a 6-phase build, not one drop:

| Phase | Scope                                                                    | Days |
|-------|--------------------------------------------------------------------------|------|
| 1     | This spec (you're reading it)                                            | 0.5  |
| 2     | Menu restructure + Online mode shell with mock data, clickable end-to-end | 1    |
| 3     | Supabase tables + auth-gated persistence (real leagues, real membership) | 2–3  |
| 4     | League creator (extensive configurator + random-generate)                | 2–3  |
| 5     | Realtime leaderboard sync                                                | 2    |
| 6     | Migrate the 9 Competition scenarios into sponsored_templates seed data + delete deprecated files | 1–2  |

This doc covers all six. The current branch (`feat/online-competitive`)
ships Phases 1–2 only. Subsequent phases get their own branches.

## Open questions for the operator

1. **3-league cap** — is 3 actually right? Could be 5. Could be unlimited.
2. **"Friends" privacy tier** — out of v1, but should it land in v2 or
   v5? Requires a friends list, which doesn't exist yet.
3. **Sponsored cadence** — weekly (high churn) or monthly (more
   ceremonial)?
4. **Real prizes** — if/when sponsors are real, who handles payout?
   COmodex, the sponsor, the university society? Legal/treasury
   question, not technical, but worth flagging now.
5. **Existing Leagues users** — anyone with saved leagues in localStorage
   will lose them when we deprecate the old mode. Migration script, or
   accept the wipe? (v0 has very few players, so wipe is probably fine.)

— end of spec —
