# Online Competitive Mode — Deep Design Bible

*Branch: `arch/design-online-20260519` · Author: world's best game designer ·
Drafted: 2026-05-19 · Spec source: `docs/ONLINE_COMPETITIVE_SPEC.md`*

This is the design bible for **Online Competitive Mode** — the merger of
the old Leagues and Competitions modes, plus a Sponsored Competitions
sub-area. It is the social heart of COmodex. Career is the craft; Tycoon
is the ambient daydream; Online is **the friend group, and the trophy
they fight for**.

If COmodex has one mode that has to feel *alive* — that has to be the
reason your WhatsApp lights up at 11pm — it is this one. Career can be
quiet. Tycoon can be quiet. Online cannot. The success metric is *number
of screenshots taken*.

This document is forensic about the current code (a Phase 5 build in
progress), honest about what is broken, and ambitious about what the
mode could become.

---

## Section 1 — Forensic Current State

### 1.1 The landing page (`LeaguesLanding.jsx`)

The first thing the player sees after picking the Online door from the
main menu. The layout is a vertical stack:

1. **Top nav.** A left arrow back to the main menu, the ceremonial
   "COmodex" label top-right (small, gold, all-caps tracking). Standard
   page chrome from `tokens.cls`.
2. **Hero.** A small kicker line in gold-warm ("Real players. Real
   leagues."), then a `clamp(2.4rem, 6vw, 3.6rem)` Playfair Display
   serif headline reading "Online competitive", then a 16px body
   paragraph spelling out the value proposition: *"Spin up a league
   with your friends or jump into a sponsored contest. Every market is
   real-time. Every leaderboard is real humans. No AI rivals."*
3. **Region 1 — Your leagues.** A grid of league cards (one to three
   max — capped by `ACTIVE_LEAGUE_CAP = 3` in `mockData.js`). Each
   card shows the league name in serif, a format chip (Standard, Pairs
   Week, etc.) colour-coded by `league.accent`, the player's current
   `#position of N`, current equity in mono numerals, day-progress bar
   filled with a gradient from the league accent to gold, and the
   day-counter (`Day 6 / 14`). Hover lifts the card 3px and tints the
   border with the accent at 67% alpha.
4. **Region 2+3 — Create + Join.** Two side-by-side action cards on
   desktop, stacked on mobile. Create has a gold "✦" icon, blurb,
   gold accent. Join has a violet "↪" icon and a violet accent
   (`#A78BFA`). Both disable with an "at cap" label when the user
   already has three active leagues.
5. **Region 4 — Sponsored preview.** Three compact cards in a
   horizontal strip showing the top three sponsored contests, plus a
   "See all N →" link to the full sponsored sub-screen. Each preview
   shows the sponsor's logo block (the two-letter mark in their accent
   colour), the sponsor's name in caps-tracking, the contest name in
   serif, and a mono metadata line (`7d · 1,247 joined`).
6. **Empty state.** If `yourLeagues` is empty after load, the cards
   region is replaced by a single dashed-border card with an italic
   prompt — *"You're not in any leagues yet. Spin one up with your
   friends or jump into a sponsored contest."* — and a single
   `cls.ctaSecondary` button to enter the creator.
7. **Loading state.** Three skeleton cards pulsing at staggered delays
   (`0`, `0.06`, `0.12`s) using the `mo` token motion presets. The
   skeleton has the same dimensions as a real card (`minHeight: 168`)
   so there's no layout shift on data arrival.
8. **Error state.** If `listMyLeagues` throws, a red-tinted
   `ErrorCard` renders with the error message and a "Try again"
   button calling `onRetry` which re-invokes `refreshLeagues`. This is
   the right pattern — silent fall-back to empty would mask Supabase
   outages.

The landing page also fetches on phase transition: whenever the user
returns from the Create / Join / Sponsored / Game sub-screens,
`useEffect([phase])` re-runs `refreshLeagues()` so the card list reflects
the new state. This is slightly wasteful (a four-screen tap-around could
trigger four `listMyLeagues` round-trips) but the cost is one cheap
Supabase select, so we leave it.

### 1.2 The Create flow (`CreateLeague.jsx`)

This is the most ambitious surface in Online today. The page is a
single-column stack of `Section` cards, each containing a
`Picker` (segmented row) or `ChipMulti` (multi-select pills). The
sections, in order:

1. **Identity.** Two text inputs — league name (max ~40 chars, serif
   font in the input itself for visual continuity with the card) and
   invite code (auto-generated random 6-char alphanumeric unless the
   creator overrides; uppercased, mono font, 8-char cap).
2. **Format.** Six options: Standard, All-In, Last Man Standing, Pairs
   Week, Inverse Week, Speedrun. Each has a one-line blurb. Renders as
   a 2-column grid of pill cards with gold tint when active. Same
   `FORMAT_LABEL` mapping as the old Competitions desk.
3. **Duration.** Six options: 1 (Sprint), 3 (Long weekend), 7 (Week),
   14 (Fortnight), 30 (Month), 90 (Season). Default 7. The hint text
   reads "One game-day per real-day" — date-locked pacing per the
   product spec.
4. **Commodities.** Two-row interface. Top row: chip-pills for
   commodity *groups* (Energy, Metals, Softs, etc.) sourced from
   `commodityGroups()` in `engine/commodities.js`. Toggling a group
   pill toggles every member commodity in or out as one operation,
   with the pill showing `✓ Group` when all-on and `+ Group` when
   any-off. Bottom row: individual commodity pills rendered with
   per-commodity colour at active-state, scrollable
   (`max-h-48 overflow-y-auto`). Default selection is the five
   "majors" — CRUDE, BRENT, NATGAS, GOLD, COPPER.
5. **Era.** Six options sourced from `data/eras.js`: a macro backdrop
   shaping the world. Each shows the era icon + name and below the
   picker a quoted "vibe" line in italic serif explains what playing
   in that era feels like. Default is whichever era is index 0 of
   `ERAS`.
6. **Modifiers.** Multi-select chips for run modifiers from
   `data/runModifiers.js` (Bear Market, Fast Markets, Low Liquidity,
   etc.) — optional, default empty. Each chip carries its modifier
   emoji.
7. **Scoring rule.** Four options: Final equity, Best weekly P&L,
   Best Sharpe, Lowest max drawdown. Default Final equity. (The Sharpe
   and drawdown rules are *currently unwired* on the engine side —
   leaderboards always sort by equity. Flagged in §1.13.)
8. **Starting cash.** Four chips: $10k, $50k, $100k, $1M. Default
   $50k.
9. **Twists.** Three toggle switches: Mid-season shocks (default on),
   MVP awards (default on), Friday digest (default off). Each is a
   row with an iOS-style pill toggle and an explanatory blurb. These
   are the *intended* hook back into the old leagues engine — but the
   wiring is incomplete (§1.11).

The bottom of the page is a `Cancel` + `Create league` button pair
(40/60 width split). Cancel returns to the landing screen; Create calls
`apiCreateLeague(final)` from `leagueApi.js`, which is a real Supabase
RPC call (`create_league_with_member`) that atomically inserts the
league row and the creator's membership row in one transaction. On
success the new league is added optimistically to `yourLeagues` and the
user is taken back to the landing screen. On failure a red error banner
appears above the CTA bar.

At the very top, a mode toggle ("Extensive" / "Randomize") lets the
player skip everything and roll a coherent preset from
`RANDOM_LEAGUE_PRESETS`. The preset includes format, duration, era,
modifiers, commodity set, starting cash, and a one-line blurb. The
randomizer also generates a stylized name (e.g. "Sharp Knives", "Velvet
Curve") from two random word pools, plus a 6-char invite code.

### 1.3 The Join flow (`JoinLeague.jsx`)

A focused page (`max-w-xl`, narrower than Create) optimized for one
job: getting an invite code into the system.

1. **Top input.** A massive centered uppercase mono input — letter
   spacing `0.18em`, fontSize 24, padding 14px — that *feels* like
   a Wordle / Words With Friends code entry surface. Auto-focuses on
   mount. Capped at 8 chars but the system uses 6.
2. **"Look up" button** to the right. Disabled until the code length
   is at least 4. Pressing Enter triggers the same lookup.
3. **Lookup.** Calls `lookupLeagueByCode(code)` which RPCs
   `lookup_league_by_invite_code` (a SECURITY DEFINER stored function
   that bypasses RLS so the user can see a league they're not yet a
   member of). The response includes name, format, duration, member
   count, starting cash, era, sponsor (or null), accent colour, and
   creator's display name.
4. **Preview card** (animates in with a spring transition once data
   arrives). Header: a small caps-tracked line *"{creator name}'s
   league"* in the league's accent colour. Big serif title with the
   league name. A 2×2 grid of stat cards (Format, Duration, Members,
   Starting cash). If an era is set, a full-width card below with the
   era icon, name, and italic vibe line. Single full-width "Join this
   league" button at the bottom.
5. **Join.** Calls `joinLeagueByCode(invite_code)` which RPCs
   `join_league_by_invite_code` — atomic insert into `league_members`
   with `on conflict do nothing`. The new league is added to
   `yourLeagues` and the user lands back on the landing page.
6. **Error.** If lookup fails ("No league with that invite code"),
   the message appears in red below the input. The preview is cleared.

### 1.4 The Sponsored sub-area (`SponsoredCompetitions.jsx`)

A grid of two-column rich cards, one per sponsored template (currently
three mock entries):

- **Bloomberg Energy Week** — sponsor accent `#F97316`, prize
  *"Bloomberg Terminal demo + £500"*, Standard format, 7-day.
- **IG Speedrun Sunday** — sponsor accent `#EF4444`, prize *"£250 IG
  account credit"*, Speedrun format, 1-day.
- **ICE Last Trader Standing** — sponsor accent `#0EA5E9`, prize *"Day
  on the desk · ICE Futures Europe"*, LMS format, 7-day.

Each card has three regions:

1. **Sponsor strip.** A horizontal band at the top in `accent + '12'`
   tint with the sponsor's logo block on the left (an 8×8 rounded
   square with the two-letter mark) and the prize chip on the right
   ("🏆 Bloomberg Terminal demo + £500").
2. **Body.** Format chip + duration mono-tag at the top; then the
   contest name in `clamp(1.4rem, 3vw, 1.75rem)` serif; then a body
   blurb (~30 words) selling the prize and the format twist.
3. **Fill bar + CTA.** "1,247 / 5,000 joined" mono line above a
   gradient progress bar (sponsor accent → gold). Then a full-width
   solid-fill "Join for free →" button in the sponsor accent.

Hover state lifts the card 4px and brightens the border. The "Real
prizes" badge on the landing page entry uses an orange tint
(`#F97316`) to set sponsored apart from the gold-accented player
leagues.

A footer note in italic serif below the grid: *"Prizes are administered
by the sponsoring partner. By joining you agree to share your final
equity and display name with that partner."* This is a real legal hook
for when the first sponsor is signed.

### 1.5 The in-league trading desk (`LeagueGameView.jsx`)

This is where the real depth is, and where the cleverest piece of code
in the whole Online stack lives — the **scenario adapter**.

The view loads in three stages:

1. **`loadLeagueWithMembership(leagueId)`** fetches the league row and
   the caller's membership row in one trip. If either is missing, an
   error card renders ("League not found (or you're not a member).").
2. **State construction.** `buildLeagueCareer(league, displayName)`
   wraps the existing `buildCompetitionCareer` factory from
   `competitionState.js` after translating the league row into a
   *scenario* shape via `scenarioFromLeague(league)`. The scenario
   shape is what `CompetitionDesk` and the format middleware already
   know how to read — `{ id, title, format, durationDays,
   focusCommodity, speedrunTargetEquity, seed, historicalEvents }`.
   This means the entire CompetitionDesk surface (chart hero, slider
   trade UI, sticky advance-day pill, position list, journal) gets
   reused verbatim. If the membership row already has a saved `state`
   blob, that blob is merged in over the freshly-built career — so
   reloading the page resumes the player exactly where they left off.
3. **`StoreProvider` wrap.** The constructed state goes into a fresh
   StoreProvider (the same reducer-based store Career and Competitions
   use). A *middleware* function intercepts certain action types to
   enforce format-specific rules — All-In blocks any second
   OPEN_POSITION after the first is open or closed; Pairs Week blocks
   imbalances by more than one between longs and shorts; everything
   else passes through unchanged.

The inner view (`LeagueGameInner`) lays out two columns on desktop:

- **Left: the trading desk** (1fr column). `CompetitionDesk` renders
  the chart hero, today's brief, the slider position-entry UI, and
  the live positions / closed trades / journal panels. The
  `liveMarket` prop passed in is the league's real-time market state:
  `{ isOpen, nextTickIn, opensIn, windowLabel, dayLabel,
  marketClosedLabel }`. This makes the desk *aware* of the wall-clock
  market window (e.g. "Market closed · opens in 14h 23m") rather than
  pretending the market is always open.
- **Right: the leaderboard rail** (320px sticky column).
  `LeagueLeaderboard` lists every member ordered by equity (descending,
  or ascending for Inverse Week) with rank number, display name,
  current equity, P&L delta in green/red, "You" pill for the caller,
  "Out" pill for eliminated players. Realtime: a Supabase channel
  subscription on `league_members` for this `league_id` re-fetches
  the leaderboard on any UPDATE / INSERT / DELETE. The "Live" status
  dot pulses softly at the top of the panel. Below the leaderboard,
  if `league.invite_code` exists, an "Invite friends" card shows the
  code in a big mono tile with a "Copy" button.

At the top: `LeagueHeader` — a glassy `backdrop-filter: blur(14px)`
sticky header showing the back button, the league name, the format
chip, the invite code (clickable to copy, in violet), the day-counter,
and the current equity + P&L (right-aligned).

### 1.6 The leaderboard (`LeagueLeaderboard.jsx`)

A presentational component with a `<motion.div layout>` per row so
position swaps animate when realtime updates land. Each row contains:

- **Rank cell** (7px wide, right-aligned, tabular-nums). Gold-warm
  for #1 and for "you"; muted for everyone else.
- **Name cell**. Serif at 14px. Bold + hi for "you", normal + body
  for everyone else. Followed by a "You" pill (gold) and an "Out"
  pill (red) where applicable.
- **Equity + P&L cell**. Right-aligned mono. Top line is the absolute
  equity; bottom line is the delta from the $50k start in green
  (profit) or red (loss).
- **Inverse Week footer**. A pink banner: *"Inverse · lowest equity
  wins"* when the league is inverse format.

The realtime feels alive — when another member closes a trade and
their equity updates, your screen sees the row's value tick and (if
the position changed) animate-reorder. The pulse on the "Live" status
indicator (1.8s opacity loop) costs nothing visually but reads as
*this is connected*.

### 1.7 The market clock (`leagueTime.js`)

The single most ambitious piece of Online's engineering. Every client
computes the same market tick from the same wall clock — *no server
cron required*. The default trading window is London 09:00–18:00,
weekdays only, 5-minute ticks (108 ticks per trading day).

Key functions:

- `windowFor(league)` normalizes the optional `trading_window` block
  in `league.config` over the default.
- `isMarketOpen(window, now)` — checks the current hour in the
  window's timezone and the day of week, returning a boolean.
- `msUntilOpen(window, now)` — when closed, walks forward in 30-min
  steps until it finds an open moment, then refines to the exact open
  boundary in 1-minute steps. Capped at 14 days lookahead.
- `msUntilNextTick(window, now)` — when open, returns the ms until
  the next 5-min boundary; when closed, falls through to
  `msUntilOpen`.
- `ticksBetween(window, fromDate, toDate)` — counts tick boundaries
  between two moments, weekend-skipping. Used to compute the
  `targetTicks` the engine should be caught up to.
- `tradingDaysSinceStart(window, startAt, now)` — counts the number
  of *real* trading days that have elapsed for the "Day N of M"
  display. Subtracts 1 because day 0 internally is day 1 to the user.

Inside the view, a `setInterval(setNow, 1000)` ticks the clock every
second. On each tick, `targetTicks` is recomputed; if it's ahead of
`currentTicks` (the engine's `state.dayIndex` minus the competition
start day), a `STEP_MARKET` is dispatched in a loop, capped at
`CATCHUP_PER_PASS = 40` per render to avoid freezing the UI if a player
returns after a week. This means a player can close the tab, go to a
lecture, and come back to a market that has correctly advanced — and
their state will replay the catch-up smoothly on next mount.

This is genuinely clever. It removes the need for a background worker
or scheduled job. Every player at 14:35 London time on a Tuesday sees
the same market state, deterministic from `(seed, ticksSinceStart)`.

### 1.8 The data model (Supabase, `001_online_leagues.sql`)

Three tables, three RPCs, and tight RLS. The shape is intentionally
small:

- **`leagues`** — `id` (uuid), `invite_code` (unique text), `name`,
  `config` (jsonb — holds every knob the creator picked plus
  `trading_window`, `accent`, `created_by_name`), `seed` (bigint —
  shared market seed), `format`, `duration_days`, `start_at`, `end_at`,
  `privacy` ('private' | 'public'), `sponsor` (jsonb or null),
  `created_by` (auth.users), `created_at`.
- **`league_members`** — `(league_id, user_id)` composite primary
  key, `display_name`, `joined_at`, `state` (jsonb — the trimmed
  career save), `equity` (numeric, default 50000), `eliminated`,
  `finished`, `final_rank`.
- **`sponsored_templates`** — sponsor jsonb, config jsonb, cadence
  ('weekly' | 'monthly' | 'one_off'), next_run_at. Empty for v1; will
  be seeded in Phase 6 from the 9 old Competition scenarios.

Three RPCs:

- **`create_league_with_member`** — atomically inserts the league row
  and the creator's membership row in one transaction. SECURITY
  DEFINER so it can do both inserts without RLS getting in the way.
- **`lookup_league_by_invite_code`** — SELECT-bypass for invite code
  preview. Returns a jsonb object with the league plus `member_count`.
- **`join_league_by_invite_code`** — inserts a membership row with
  `on conflict do nothing`, returns the league row.

RLS policies:

- `leagues`: SELECT allowed if the league is public OR the caller is
  a member (via `is_league_member` helper to avoid recursive RLS on
  `league_members`). INSERT allowed if `created_by = auth.uid()`.
  UPDATE allowed only by the creator and only before `start_at`.
- `league_members`: SELECT allowed if the caller is a member of the
  same league. INSERT requires `user_id = auth.uid()`. UPDATE allowed
  for own row only (so members can save their `state` and update
  their `equity`, but not anyone else's).
- `sponsored_templates`: SELECT for all authenticated users. No
  INSERT / UPDATE policy — only the service role can write.

The data model is honest about its scope: enough to run a real league
end-to-end with friends, atomic where it matters, and not over-built.

### 1.9 Auth + RLS

Auth is Supabase email magic links (existing). Every Online surface
checks `useAuth()`; if the user isn't signed in, the API calls throw
"You need to be signed in." The RLS policies are the security boundary
— even if a malicious client bypassed the UI, they couldn't see
leagues they're not a member of, and they couldn't update other
players' rows.

One thing the auth layer does *not* yet do: surface a "sign in to
create a league" CTA on the landing page when the user is anonymous.
Today, an anonymous user sees the landing page with an empty
`yourLeagues` list (no error) and can click Create — which then errors
on the RPC call. This is jankier than it needs to be. (Flagged §1.13.)

### 1.10 Visual surface

Online consistently uses `src/styles/tokens.js`. Every surface card
uses `surface.raised` background + `surface.borderHi` border. Every
hover uses `accent + 'AA'` for the border tint. Every CTA primary
button uses the `cls.ctaPrimary` recipe (gold-base background, dark
text, rounded-full). Every CTA secondary uses `cls.ctaSecondary`
(transparent background, gold border, gold text).

The motion presets `mo.fadeUp` and `mo.stagger(i)` are used everywhere
— a 12px y-offset + opacity-in, spring transition, with stagger delays
of ~50ms between cards.

Type ramp: `type.serif` (Playfair Display) for headlines and league
names; `type.mono` (JetBrains Mono) for numerals, codes, and timer
text; default sans for body. Body sizes from `type` ramp:
`bodyLg` (16) on hero copy, `body` (14) on card descriptions, `meta`
(12) on labels, `micro` (11) on metadata.

Compared to Career and Tycoon: Online feels *more refined* than Career
(which still has flat-layout legacy components) and *similar to* the
post-refresh Competitions surface. Tycoon has its own visual identity
(more spreadsheet-coded, less ceremonial). Online sits closer to the
"luxury fintech" target than any other mode — a good thing, given it's
the most-shared surface.

### 1.11 What was lost in the merger

This is the heaviest design debt in the codebase right now. The old
Leagues mode had **four interlocking systems** that didn't make it
into the new Online surface:

1. **Themes** (`engine/leagueThemes.js` — 96 lines). Six themed
   "worlds" — Energy Crisis, The 2008 Replay, Green Transition,
   Inflation Era, Soft Commodities, Wildcard — each with a starring
   commodity set, event bias multipliers across categories (energy,
   metals, ags, macro), an accent colour, a glyph, and a sample
   headline. Themes shape *what kind of market* a league plays in.
   Today the new Online surface has Eras (the macro backdrop) but not
   Themes (the event spotlight). The themes engine is sitting in the
   tree, exported, untouched.

2. **Mid-season shock events** (`engine/leagueShocks.js` — 349 lines,
   12 templates including Hormuz Blockade, Surprise Fed Cut, China
   Property Contagion, Houthi Refinery Strike, OPEC Surprise Hike).
   The old MidSeasonShock.jsx component had a host-pick-3 → vote →
   apply flow. The new CreateLeague.jsx has a "Mid-season shocks"
   twist toggle, but **nothing reads it** — no shock fires, no vote
   surfaces, no card appears at the midpoint. The mechanism is
   dormant.

3. **MVP awards** (`engine/leagueAwards.js` — 240 lines: Sniper of
   the Season, Iron Stomach, Comeback, Oracle). Same story — the
   "MVP awards" toggle exists; the computation engine exists; nothing
   wires them together at end-of-league.

4. **Friday digest + Power Rankings** (`engine/leagueDigest.js` +
   `engine/powerRankings.js`, plus the LeagueReveal.jsx UI). The
   "Friday digest" toggle exists; the engine is in the tree; no
   surface in Online renders it. The most-cited "highest leverage
   social moment" in `FEATURES.md` is currently producing zero
   shareable artefacts.

This is genuine product debt, not just code debt. The toggles in the
Twists section of CreateLeague *promise* features the user can't
actually experience. A player who creates a league with all three
twists on and waits for the Friday digest to drop will wait forever.

### 1.12 What's mocked vs. real

- **`yourLeagues`** — REAL (`listMyLeagues` is a Supabase query).
- **Create league** — REAL (RPC `create_league_with_member`).
- **Join by invite** — REAL (RPCs `lookup_league_by_invite_code` and
  `join_league_by_invite_code`).
- **Leaderboard** — REAL (Supabase select + realtime channel).
- **Save state** — REAL (debounced 600ms upsert on `league_members`).
- **Sponsored competitions** — MOCK (the three Bloomberg / IG / ICE
  templates live in `mockData.js`; the `listSponsored` function exists
  but `sponsored_templates` is empty in production until Phase 6).
- **Member counts on sponsored cards** ("1,247 joined") — MOCK
  hardcoded values.
- **Prizes** — MOCK strings; there is no payout integration.
- **Themes / shocks / awards / digest** — MOCK toggles with no engine
  wiring.

### 1.13 Bugs and fragility

A forensic list of things that are wrong, brittle, or weird:

1. **Scoring rules don't sort.** `CreateLeague` exposes Sharpe and
   Lowest-Drawdown scoring, but `LeagueLeaderboard` only sorts by
   `equity`. The scoring choice is recorded in `config.scoring` and
   silently ignored.
2. **The cap is enforced UI-side only.** `ACTIVE_LEAGUE_CAP = 3`
   disables the Create / Join cards but a determined user could
   bypass via direct API calls. Server-side enforcement is missing.
3. **Anonymous user UX.** As above: an unsigned-in user can navigate
   into Create and hit the API, getting a confusing error rather than
   a sign-in prompt.
4. **`joinLeagueByCode` silently no-ops if the user is already a
   member.** `on conflict (league_id, user_id) do nothing`. The UI
   then optimistically adds the league again, leading to a duplicate
   card on the landing page until the next refresh.
5. **Member count off-by-one risk.** `listMyLeagues` does a second
   round-trip to count members per league. If a member joins between
   the first and second query, the count is one off. Minor; not worth
   fixing.
6. **No leave-league surface.** Once you join, there's no UI to leave.
   You're stuck for the league duration. Combined with the 3-cap,
   this is annoying.
7. **No "league ended" state.** When `end_at` passes, nothing in the
   UI changes — the league is still rendered as active. There's no
   final-rank computation, no end card, no Hall of Fame entry.
8. **Catch-up loop blocks input.** When a player returns after many
   ticks, the `STEP_MARKET` loop runs synchronously in the render
   commit phase. Cap of 40 ticks per pass smooths it, but on a slow
   device with weeks of missed ticks it can feel sticky.
9. **`saveMyLeagueState` saves *every* state change.** Debounced 600ms,
   yes, but a heavy session is still many writes. Fine at small scale;
   needs an idle-batch strategy if Online gets traffic.
10. **No DST handling.** `leagueTime.js` admits this — `atHourInTz`
    is "approximate" across DST transitions. A March/October crossing
    could shift ticks by an hour. The comment correctly notes that 5-min
    ticks make this invisible most of the time.

These are not blockers — Online is functional today. But every one of
them is a small drag on the experience, and a few (#1, #6, #7) are
felt by any player who pushes the system at all.

---
