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

## Section 2 — What's Working, What's Wrong

### 2.1 Five strengths

**1. The scenario adapter is a quiet masterpiece.** The whole league
trading desk is the CompetitionDesk verbatim, wrapped in a store
provider with a different initial state and a different middleware
function. That means every improvement to CompetitionDesk lands in
Online for free — and vice versa. It's the cleanest piece of reuse
in the codebase. No design pattern; just a small adapter
(`scenarioFromLeague`) and the discipline to keep the desk
scenario-shaped.

**2. The market clock is genuinely impressive engineering.** Computing
deterministic ticks from wall-clock time across every client, with no
server cron, with a catch-up loop that gracefully handles a player
returning after a week — this is the kind of thing that would take
two engineers and a Redis instance at most other companies. It's
also what makes the *premise* of Online viable on a tiny
society-scale infrastructure budget.

**3. The Create flow respects the player.** The "Extensive" tab gives
real configurability — every knob the spec asked for and a few more.
The "Randomize" tab gives an escape hatch that rolls coherent combos
instead of nonsense. The default selections are sane enough that
hitting Create with no changes produces a workable league. This is
the right balance: deep when you want it, fast when you don't.

**4. The leaderboard rail is the right shape.** A 320px sticky
column to the right of the desk that updates in real time as your
friends close trades. The layout-animated row swaps when positions
change is *the* moment Online has to deliver on, and it does.
Combined with the "Live" pulse indicator and the inline P&L deltas,
it reads as alive without being noisy.

**5. The visual surface is already at "shareable" quality.** Most
modes in COmodex still need a design pass before screenshots look
good. Online doesn't. The sponsored cards, the league cards, the
join-preview card, the leaderboard rail — all of them would pass as
finished product surface. This matters disproportionately because
Online is where the screenshots come from.

### 2.2 Eight problems

**1. The Twists toggles lie.** Three toggles in the Create flow
promise features (shocks, MVP awards, Friday digest) that the engine
doesn't deliver. A player who turns them on expects something to
happen and is disappointed. The fix is either to wire the engines or
to hide the toggles until they work — but the current state is the
worst of both worlds.

**2. There's nowhere to socialise inside a league.** No chat thread,
no trash talk, no reactions. The leaderboard tells you that your
friend made $4k today, and you can't say anything about it inside
the app. WhatsApp is the de facto social layer — which is fine, but
it means *every* social moment happens off-platform, which means
every screenshot you take of Online has to be manually shared. That
friction is real.

**3. The empty-room problem is unaddressed.** A new player on the
landing page with no leagues and no friends sees one empty-state
card and a Sponsored grid full of "1,247 joined" claims they can't
verify. There's no nudge toward the highest-leverage first action
(joining the Exeter CTS society league), no friend suggestions, no
"someone from Exeter recently created a league" surface.

**4. End-of-league is a void.** A league with `end_at` in the past
just keeps rendering as active. There's no end screen, no winner
declaration, no MVP awards readout, no Hall of Fame entry, no
"create next season with same roster" CTA. The most meaningful
moment in the OSM-style season — the trophy lift — doesn't exist.

**5. Sponsored is half-mocked, half-real, fully unclear.** The
sponsored cards show fake join counts, fake prizes, and lead to a
real Supabase insert when joined. The user can't tell what's a demo
and what's binding. When real sponsors land, the existing UI will
need a credibility audit (and a way to disambiguate the "showcase"
sponsors from the real ones during transition).

**6. There's no profile presence inside Online.** Your leaderboard
row says "Alex" in serif and shows your equity. There's no avatar,
no Trader Tier badge, no nationality flag, no history hover ("Alex
won the Maths Department League last season"). The social fabric
needs faces.

**7. There's no notification surface.** When a friend joins your
league, when the midpoint shock votes, when the Friday digest
drops, when the season ends — none of these push to your phone,
none of them land in your inbox, none of them even show as a badge
on the Online door from the main menu. Engagement loses to apps
that *do* remind.

**8. The 3-league cap is a hand-grenade.** It's the right product
instinct (force focus) but the implementation is unfriendly. There's
no way to *finish* or *leave* a league, so the cap becomes a 14-day
or 30-day lockout whenever it triggers. The first time a player gets
"Cap reached — finish a league first" with no path to finishing one,
they bounce.

### 2.3 Merger debt — Leagues features lost

Beyond what was already named in §1.11, the merger from Leagues +
Competitions → Online took with it:

- **The Friday reveal ceremony.** In the old mode, Friday 17:00 UTC
  unlocked a multi-screen "this week in your league" recap with
  member-by-member headlines. The unlock-until-Friday mechanic is
  exactly the OSM-cadence move that made the old mode sticky on a
  *weekly* basis. Online has no Friday yet.
- **The Sunday Power Rankings.** 200-word auto-generated commentary,
  voiced as a clipped FT-style write-up. The engine
  (`powerRankings.js`, 384 lines) is in the tree, deterministic per
  (league, week), with multiple template pools so weeks read
  differently. No surface renders it in Online.
- **The Season Awards screen.** The old `SeasonAwards.jsx` rendered
  Sniper / Iron Stomach / Comeback / Oracle as a multi-card recap at
  season end. Online's end-of-league surface doesn't exist.
- **The themed leagues system.** Six themed worlds with starring
  commodities and event biases. The new Online configurator has Eras
  (the macro backdrop) but not Themes (the event spotlight) — two
  *different* knobs the old mode had both of.
- **Mid-season shock votes.** Host-pick-three → member-vote → apply
  shock at midpoint. The 12 templates exist; the UI doesn't.

The right framing: the merger *flattened* what was previously a
two-mode ecosystem into a single surface, and in doing so it dropped
most of the things that made the long-form Leagues mode feel like a
season rather than a leaderboard.

### 2.4 Mock-data debt — Sponsored

The three Bloomberg / IG / ICE cards in `mockData.js` are placeholder
quality, and the player can tell. The blurbs are functional, the
prizes are believable, but the *join counts* are stuck (1,247 / 412
/ 854) — they never tick. The *starts_in_days* field is also static
and visibly wrong if you check the same screen two days later.

This is fine for an internal demo, brutal for a real player. The
sponsored sub-area should not ship to public users in its current
mock state. The Phase 6 work to seed `sponsored_templates` from real
data is the prerequisite for credibility.

A related debt: the 9 old Competition scenarios (Volatility Week,
OPEC Week, Speedrun, All-In, Pairs Week, Long-Only, Last Man
Standing, the two historical scenarios) need to be migrated into
template form. Once that happens, the sponsored grid populates with
*nine real curated contests* instead of three mocked ones — which is
the difference between "barely populated" and "weekly rotation
visible."

### 2.5 Empty-room risk

Online is a multiplayer mode in a product with maybe 80 active users
this term and 200 next term, on a good day. The empty-room failure
mode is severe:

- Player creates a league, invites three friends, two of them never
  log in. Leaderboard shows the player at #1 of 2, with one inactive
  row sitting at $50,000.
- Player joins a sponsored contest, sees 1,247 joined, then sees a
  leaderboard with seven names on it.
- Player tries to join via invite code but the friend who sent the
  code typed it wrong.

The product has to compensate for low absolute density with high
*perceived* density — through Society Page features, NPC commentary,
Power Rankings even on small leagues, and ceremonial Cup events that
concentrate everyone's attention on the same league at the same
time. A sparse multiplayer mode reads as a *broken* multiplayer mode
unless the design covers it.

### 2.6 Competitive-but-not-stressful

The product's audience is university students who want to play with
their friends, not professional competitive gamers. The competitive
loop has to *bite* without *grinding*. Today:

- **Bites well:** the leaderboard rail, the live P&L deltas, the
  format chips. You always know where you stand.
- **Bites too hard:** the 3-cap. Last Man Standing format with no
  re-entry. The opacity of the scoring rules (Sharpe and drawdown
  are listed but don't actually sort).
- **Doesn't bite enough:** the lack of an end ceremony. The lack of
  trash talk. The lack of any "moment of truth" between league start
  and league end — except the daily tick of equity, which gets
  numbing by week 3.

The OSM model gets this right: weekly drama (transfer windows,
midweek injuries, results day) keeps the season *paced* between the
start whistle and the trophy. Online needs the same — paced drama.
That's what the shocks, the digest, the rankings, and the Cup
mini-tournaments collectively provide. Without them, a 30-day league
is 28 days of grind plus 2 days of bookends.

### 2.7 Mobile fit

The desktop layout is `grid lg:grid-cols-[1fr_320px]` — desk left,
leaderboard right. On mobile the rail collapses below the desk,
which works but means the player loses the live-leaderboard sense
that's the whole point of being in a league. Two-thirds of usage
will be mobile (between lectures, at the gym, on the tube), so this
is a real problem.

Specific mobile issues:

- The 320px leaderboard rail becomes a full-width section below the
  desk on mobile, but it doesn't sticky-position there, so it's
  invisible during active trading.
- The sponsored cards stack to one-column at `<md`, which is fine,
  but the sponsor logo + prize chip can wrap awkwardly on narrow
  screens.
- The CreateLeague picker grids (2-col, 3-col, 4-col) collapse to
  single column on narrow viewports, which makes the whole page very
  long. The format section alone is six tall cards.
- The invite-code entry on JoinLeague is well-sized for thumbs but
  the auto-focus on mount triggers the mobile keyboard immediately,
  which is appropriate but pushes the rest of the page below the
  fold.

The right mobile pattern is probably a **tabbed bottom-sheet** on
the league game view: chart fills the screen, swipe up reveals the
leaderboard, swipe up again reveals the digest / chat. Or a sticky
mini-leaderboard widget showing top-3 + you, expanding to full on
tap. Either way: the current "desktop with stacked sections" mobile
is the weakest part of an otherwise polished surface.

---

## Section 3 — Twenty-Five Huge Features

What follows is the ambition list. Not a backlog, not a roadmap — a
catalogue of *moves Online could make* if we decide it deserves to
become the centre of gravity for COmodex. Each one is sized, located in
the code, and benchmarked against an external product that already
proves the pattern works. They are written to be argued with, not
shipped wholesale. The operator's job is to pick the half-dozen that
together turn Online from "a leaderboard you check" into "the
WhatsApp-group main topic".

The ordering is *thematic*, not priority. Features 1–13 are the
**Leagues core** (the friend-group rituals). Features 14–20 are
**Leagues social mechanics** (the things that make a league feel
*alive between Mondays*). Features 21–23 are the **Sponsored /
Featured surface** (the discovery and brand layer). Features 24–25 are
**cross-cutting Online** (the glue between everything else). Risks are
called out per-feature; effort is XS (a day), S (a week), M (a
sprint), L (a month), XL (a quarter).

### Feature 1: Port the Themed Leagues from the old code

*Sanctions World, Green Transition, Pandemic Week, Stagflation,
Shale Boom — pre-built league configs that drop you into a moment in
history with the commodities, the events, and the personality all
pre-wired.*

**The problem.** A blank-page league creator is a beautiful
configurator that nobody fills in. Eight format options, six durations,
three modifier slots, an era picker — the cognitive load is the
opposite of the "open it on the tube, send the invite code by 11pm"
behaviour we want. Themed leagues solve the cold-start: the eight
themes already exist in `engine/leagueThemes.js` (the old Leagues mode
had Sanctions World, Pandemic Week, Stagflation Returns, Shale Boom,
Green Transition, Crypto Winter, Trade War, Pirate Season). They are
narrative, opinionated, evocative. They are also currently dead code.

**Mechanics.** Above the configurator on `CreateLeague.jsx`, add a
**"Start from a theme"** carousel — eight cards horizontal-scroll,
each with the theme's poster art, name, one-line pitch (*"OPEC plus
Russia plus Iran. Oil only. Volatility +60%. Ten days."*), and a
"Spin one up" button. Tapping a card pre-fills every section of the
configurator with the theme's defaults (commodities, era, modifiers,
duration, mid-season-shock toggle on). The creator can then *adjust*
anything before hitting Create. The configurator stays — the carousel
is just a 90%-of-cases shortcut. Themes also become surfaceable inside
the league header during play (*"This is a Pandemic Week league"*)
and on the end screen (*"You finished 2nd in Pandemic Week — 'Steady
hand'"*). Hooks into the existing `leagueThemes.js` engine module —
no new logic, just wiring.

**UI/UX.** Horizontal-scroll card carousel above the configurator,
8 cards, 240×320 each, snap-to-card. Theme posters in
gold-on-black serif. "Customize" link below the carousel for the
hand-craft path. Theme name persists into the league card and the
header banner.

**Benchmark.** Football Manager's *"Start an unemployed manager"*
preset selection — you pick a romantic starting situation rather than
hand-tuning every variable.

**File paths.** `src/modes/online/CreateLeague.jsx` (add
ThemeCarousel section at top); `src/engine/leagueThemes.js` (already
exists, wire its outputs into `LEAGUE_FORMATS`, `DURATIONS`, and
modifier arrays); `src/modes/online/mockData.js` (add `THEMES`
fixture for the carousel preview).

**Why dramatic.** The configurator becomes a *fallback* instead of
the *front door*. First-time creators get a one-tap path to a
named, opinionated league with personality. This is the difference
between "fill this form" and "pick a poster" — and posters get sent
to WhatsApp groups, forms don't.

**Risk:** very low — pure repurposing of existing engine code.
**Effort:** S. **Dependencies:** none.

### Feature 2: Mid-season Shock events

*A scripted news event mid-league that whipsaws the market, ranks
shake, and the WhatsApp group lights up at 9am with "did you see what
just happened to copper".*

**The problem.** A 14-day league is currently 14 days of identical
daily ticks. Equity drifts. The leader leads. The bottom-feeders
disengage by day 7. There is no *moment of truth* between Day 1 and
Day 14 — no equivalent of the OSM transfer window, the FPL price
drop, the Wordle daily reset. The mode is mathematically a tournament
but emotionally a screensaver. You need *paced drama*: a thing the
player actively waits for, that resolves *during* the season, that
they can talk about afterwards.

**Mechanics.** At a randomly-seeded point ~40% through the league
duration (so day 5–6 of a 14-day, day 12–14 of a 30-day), a
**shock event** fires. The event is one of ~20 scripted scenarios
already in `engine/leagueShocks.js` — *Surprise OPEC cut, Fed
emergency rate hike, Strait of Hormuz incident, copper mine collapse,
sudden Yen intervention.* It is announced 6 hours before it fires (a
push notification, an email, a banner in the league header — "Shock
incoming: Friday 6pm GMT"). At fire time, prices jump by a
preconfigured magnitude and direction. Every position is repriced.
Some players double their lead. Some players blow up. The leaderboard
reorders, sometimes dramatically. Shocks are *opt-in at league
creation* (twist toggle, default on) and visible on the league card
("Shocks: on") so joiners know what they're agreeing to. Shocks
become the league's *Friday-night live event*.

**UI/UX.** A countdown chip on the league header during the
warning window. A full-screen takeover (8-second motion, gold
serif headline, the shock's name, the dramatic chart of the affected
commodity, sound design) at fire time. A "Shock report" entry in
the league timeline showing who survived, who died, and the equity
delta per member.

**Benchmark.** Fantasy Premier League's *Triple Captain
deadlines* meets *Among Us emergency meetings* — a synchronized
event with stakes everyone is watching.

**File paths.** `src/engine/leagueShocks.js` (exists, just wire
it); `src/modes/online/LeagueGameView.jsx` (add `<ShockBanner />`
and countdown logic); `src/modes/online/LeagueGameView.jsx`
(post-shock toast and recap); push-notification service worker
(`src/utils/notifications.js`, new file); `supabase/migrations`
(add `league_shocks` table for scheduled-fire timestamps).

**Why dramatic.** This is the single biggest delta between
"watching equity drift" and "playing a live game". It converts a
passive ladder into an active narrative. Real-time co-presence is
the multiplier the mode is missing.

**Risk:** medium — needs push notifications (new infra) and careful
balancing (a too-large shock makes the league luck-based). **Effort:**
M. **Dependencies:** push notifications, league_shocks table.

### Feature 3: The Friday Digest email

*Every Friday at 6pm, every league member gets an FT-style
power-rankings email with the week's leader, the week's biggest
mover, the most-traded commodity, and the editorial line of the
week.*

**The problem.** Mobile re-engagement. Even an active league member
goes 24–48h without opening the app. The push-notification channel
is fragile (iOS Safari is hostile, half of users disable
notifications). Email is the most reliable re-engagement primitive
on the internet. It's also the most ceremonial — a Friday email
*about your league* is a small piece of weekly theatre that costs
nothing once built, and pulls people back in for the weekend
trading session.

**Mechanics.** Supabase cron (or a tiny scheduled worker) runs every
Friday at 18:00 GMT. For each active league with `digest_enabled =
true` on its config, it computes:

- **Power Rankings:** member 1..N by equity, with delta-from-last-week
  arrows
- **Biggest mover:** the member who moved the most positions
  up/down this week
- **Most-traded commodity** across the league (aggregate volume)
- **The week's hero trade** (largest single-trade PnL)
- **The week's blow-up** (largest single-trade loss — named,
  affectionately)
- **Editorial line:** a templated one-paragraph from
  `engine/leagueDigest.js` matched to the league's state (close race
  → "Three-way photo finish heading into the back half." runaway
  leader → "Marlowe has the league by the throat — who breaks first?")

The HTML email uses the COmodex serif and gold-on-dark palette.
Subject line: *"The Maths Department — Week 2 Power Rankings"*.
Footer has a *"View league"* deep link and an unsubscribe.

**UI/UX.** The email itself is the surface. In-app, the same digest
also renders as a *Friday card* in the league timeline, archived
forever so you can re-read week 1 from week 8.

**Benchmark.** The Athletic's *Tifo Football weekly* meets
*Strava's weekly summary email* — a ceremonial summary, low effort
to consume, weirdly addictive.

**File paths.** `src/engine/leagueDigest.js` (exists, extend it);
`supabase/functions/league-digest/index.ts` (new edge function);
`supabase/migrations` (add `digest_subscriptions` table); `src/modes/
online/LeagueGameView.jsx` (the in-app archive card).

**Why dramatic.** Email is the only channel that survives WhatsApp,
iOS, and student laptops simultaneously. A weekly ceremonial summary
is a *promise of pacing* — players plan their week around it.

**Risk:** medium — email deliverability is a tax (SPF/DKIM/DMARC
config, ESP choice). The editorial templating must avoid feeling
robotic. **Effort:** M. **Dependencies:** Supabase edge functions,
transactional email provider (Resend or Postmark).

### Feature 4: League trash-talk thread

*A persistent chat thread per league, pinned at the bottom of the
league view, where members rib each other in real-time after every
big move.*

**The problem.** The league exists in the app; the conversation
about the league exists in WhatsApp. Every screenshot taken,
every "did you see what just happened to copper" message, every
mid-week roast happens *outside* COmodex, in a channel we don't
own and can't instrument. That conversation is the *product* — and
it's leaking. We can't make it not happen in WhatsApp (and we
shouldn't try; that's where the friends live). But we *can* make
the in-app surface a place where the *receipts* live: the cited
trade, the equity-graph screenshot, the gif of a chart going to
zero. A chat thread in-context is the right vehicle.

**Mechanics.** A `<LeagueChat />` panel pinned to the bottom of
the league view, expandable to half-screen. Threaded by day (each
day's market action gets its own collapsible block, so day 3's
chat doesn't drown day 14's). Members can post text, gifs, and
**trade citations** — a one-tap "share this trade" button next to
every executed order that posts an auto-card to the chat: *"@elena
went long copper 2.5x at $4.18 → up $1,240 (+2.8%)"*. Posts
support reactions (👀, 🔥, 😂, 💀, 🧊 for the cold-blooded
trader). System events (member joined, shock fired, day rolled,
final ranks settled) also post to the chat so it stays *populated*
even in quiet hours. Realtime via Supabase channels.
Rate-limited (10 posts/min/user). Reportable (basic moderation).

**UI/UX.** Mobile-first: a floating chat bubble bottom-right with
unread count, taps open a half-sheet. Desktop: right rail panel
collapsible to a vertical strip. Inputs are tappable from anywhere
in the league view without context loss.

**Benchmark.** Discord channel inside a Football Manager save —
the conversation about the game *inside* the game.

**File paths.** `src/modes/online/LeagueChat.jsx` (new);
`src/modes/online/LeagueGameView.jsx` (mount the chat panel);
`supabase/migrations` (`league_messages`, `league_message_reactions`
tables); Supabase realtime subscription on `league_messages`;
`src/modes/online/leagueApi.js` (postMessage, listMessages).

**Why dramatic.** Owns the conversation. Every gif, every roast,
every "I called it" — captured in-product. Becomes a longitudinal
record of the friend-group's season. Year 2, you can re-read your
first league.

**Risk:** medium — moderation, abuse vectors, the "first chat
sent is awkward" cold-start problem. **Effort:** M-L. **Dependencies:**
Supabase realtime channels, basic moderation tooling.

### Feature 5: Friend-of-friend league visibility

*See your league members' other leagues. Tap their name → see
they're also in "Sigma Crew" and "Econ Society Week 4". Tap a
league → if it's public-discoverable, see its leaderboard.*

**The problem.** Network discovery. COmodex's growth is
viral-by-design — a friend invites you, you join. But there's no
mechanism for *that friend's other friends* to surface. You and
your maths-degree friend are in "The Maths Department" together;
they're also in the cricket team's league; you have no idea, no
way to surface it, no way to opt in. The graph is invisible. Every
real social product has a "people you may know" mechanic
specifically because the second-degree graph is where 80% of growth
lives.

**Mechanics.** On every league member's hover-card (or tap on
mobile), show their **other public leagues** as small chips. *"Also
in: Sigma Crew (4th of 8) · Econ Society Week 4 (1st of 12)"*. Each
chip is tappable. If the target league is **public-discoverable**
(a new privacy tier — opt-in, not the default), the player can view
its standings and request to join. If the league is **friends-only**
(another new tier, gated to people you share at least one league
with), they can tap to join directly. If it's **private**, the chip
is non-clickable, presence only. Each league has a privacy slider
during creation: Private / Friends-of-members / Public. Default is
Friends-of-members, which is the social default of most chat
apps (and the right one here — it's how second-degree growth
happens organically without spam).

**UI/UX.** Hover-card on desktop (200ms delay); tap-and-hold on
mobile (300ms). Chips use the league's accent colour. The user's
own ranks render in their gold. Privacy iconography (lock,
friends-glyph, globe) on each chip.

**Benchmark.** Strava's *"clubs your friend is in"* surface,
LinkedIn's *"second-degree connections"* discovery.

**File paths.** `src/modes/online/LeagueMemberCard.jsx` (new
hovercard component); `src/modes/online/LeagueLeaderboard.jsx`
(mount the hovercard on each row); `src/modes/online/leagueApi.js`
(`listSharedLeagues(userId)` query); `supabase/migrations` (add
`privacy_tier` enum column on `leagues`); RLS policies update.

**Why dramatic.** Turns a closed graph into an open graph
*selectively*. Growth without spam. Every league member becomes a
discovery surface for the next league. This is the difference
between "OSM, where you have to know the code" and "Strava,
where you find your training group naturally".

**Risk:** medium — privacy model has to be right (defaults
matter). RLS complexity. **Effort:** M. **Dependencies:** none
blocking, but pairs naturally with a future friends-list.

### Feature 6: The Exeter Cup

*An annual society-wide knockout tournament, every Exeter Commodity
Trading Society member auto-enrolled, played out across a
February-to-May bracket, with the winner's name engraved in the app
and on the society's real-life trophy.*

**The problem.** The product is named for a real society, sold to
that society, and grows through that society — but the app itself has
no *society-level* event. Every league is friend-group sized. The
society's 200 members never share a single competitive frame. The
Exeter Cup is the *yearly capstone* that makes the whole product feel
like it has a season — like Wimbledon, like the Champions League
final, like the FPL season cup. Without it, COmodex is a year-round
ticker. With it, the year has a *shape*.

**Mechanics.** A *Cup* is a 12-week knockout tournament. Every
society member opts in (default on, opt-out available). Round of 256
→ round of 128 → ... → final, each round a 7-day Standard league
between you and one randomly-drawn opponent (with handicap
adjustments — see Feature 19). Win your round, advance. Lose, you're
out but you stay in a "consolation league" for fun. The bracket is
**visible to everyone in the society** from week 1 — a giant
tournament tree, your run highlighted, your potential opponents
named. The final is a *public spectacle*: a single 7-day head-to-head
streamed in-app on a "Watch Live" page, with the rest of the society
spectating and trash-talking via chat. The winner gets:
- A permanent **gold trophy badge** on their COmodex profile, year +
  rank engraved
- A line on the society's in-app **Hall of Fame** page (Feature 8)
- Whatever real-world prize the society arranges (the named-after-them
  cocktail at the AGM, the seat at high table, the LinkedIn header
  rights)

**UI/UX.** A new top-level "The Cup" entry inside Online (only
visible during Cup season, Feb–May). The bracket tree is the
hero — fullscreen on desktop, swipeable horizontal on mobile, your
run pulsing in gold. Round-by-round storylines render below the
bracket as a *timeline of cup runs*: "Round of 64: @marcus dispatched
@kayla in a Speedrun finish." Each round is a real 7-day league
under the hood.

**Benchmark.** Wimbledon's bracket meets FPL's *Season Cup*
knockout — a yearly tournament that sits *on top of* the regular
leagues and gives the year a culminating moment.

**File paths.** `src/modes/online/CupBracket.jsx` (new);
`src/modes/online/CupHub.jsx` (new top-level Cup landing);
`src/modes/online/OnlineCompetitiveMode.jsx` (mount Cup phase
conditionally during Cup season); `src/engine/cupDraw.js` (new —
seeded random bracket draw with handicap weighting);
`supabase/migrations` (add `cups`, `cup_rounds`, `cup_matches`
tables); `src/modes/online/leagueApi.js` (createCupRoundLeague).

**Why dramatic.** Gives the year a *culminating event*. Converts
COmodex from "a thing you play" into "a thing you compete in". The
society's annual cycle becomes the app's annual cycle. Hall of
Fame entries are the long-tail reward.

**Risk:** medium — needs society-scoping logic (which we don't
have yet — a `societies` table is implied). Drop-out rates in
knockout brackets are high (lose round 1, you're done 87 days
early), hence the consolation league. **Effort:** L. **Dependencies:**
a `societies` table, handicap system (Feature 19) for fairness,
auth gating by university email.

### Feature 7: Weekly Power Rankings with editorial commentary

*Every Monday morning, every active league gets a Power Rankings
page — every member ranked 1..N with a one-paragraph editorial blurb
written by the system about their week.*

**The problem.** The leaderboard tells you the rank. It doesn't
tell you the *story*. The player in 3rd of 8 doesn't know if they
were 1st last week and crashed, or if they were 7th last week and
climbing. The player in 1st doesn't know if they're cruising or if
the field is closing. The numbers are *factual* — but a competitive
mode needs *narrative*. The same data, told by an editor, becomes
something you actively want to read on Monday morning.

**Mechanics.** Extends the Friday Digest (Feature 3) but in-app and
weekly, not email-only. Every Monday at 9:00 GMT, the league
generates a **Power Rankings** page with each member listed in order
+ a 30-word editorial blurb. The blurb is templated from a library of
~60 phrases keyed on the member's week-shape:
- "Marlowe holds the line. Up 4.2% this week, still leading by a nose,
  but the field is closing — Kayla within 1.8% and climbing."
- "Tom is in trouble. Down 6.1% on a copper short that didn't pay,
  he's slipped to 5th and the leaderboard isn't kind."
- "Quiet week from Sarah. Flat at 2nd, no big trades, banking the lead
  she built in week one. Defensive."

Templates pull from real metrics (weekly delta, position change,
biggest trade, traded volume) and a personality dictionary tuned by
the league's theme (a "Pandemic Week" Power Rankings sounds different
from a "Stagflation" Power Rankings). Stored in a `power_rankings`
table, so old weeks are re-readable. The current week's rankings are
the **default opening tab** on the league view every Monday — you
see your story before you see the leaderboard.

**UI/UX.** A scrollable list of "ranking cards", one per member.
Each card: rank chip (1st in gold, 2nd in silver, 3rd in bronze,
rest in subtle violet), the editorial paragraph in serif, a sparkline
of the week's equity. Tap a card → see that member's full week,
their trades, their commentary thread.

**Benchmark.** ESPN's *Power Rankings columns* — same idea (sports
teams) applied to a friend-group league.

**File paths.** `src/engine/leagueDigest.js` (extend with
weekly-ranking templates); `src/modes/online/PowerRankings.jsx`
(new); `src/modes/online/LeagueGameView.jsx` (add Monday tab);
`supabase/migrations` (`power_rankings` table); cron job alongside
the Friday Digest's edge function.

**Why dramatic.** Gives every player a *story about themselves*
once a week, written in the third person, addressed to the league.
Self-narrative is one of the most engaging things a product can
generate — see Spotify Wrapped, Strava Year in Sport, Duolingo's
weekly recap.

**Risk:** low — templates can be tested in isolation, no live
infra. The only real risk is *flatness* in writing; the templates
need real craft. **Effort:** S-M. **Dependencies:** Friday digest
infra (cron, edge functions).

### Feature 8: League Legacy / Hall of Fame

*Every finished league becomes a permanent, shareable, archived
record — winners enshrined, final standings preserved, the season's
shape captured forever in a single screenshottable page.*

**The problem.** When a league ends, it currently vanishes. The
leaderboard freezes, the players disperse, and within a week the
whole season is forgotten. There is no *artefact*. Players who
finish 1st-of-8 in a friend league deserve a permanent receipt of
that win — something they can link to on LinkedIn, screenshot for
the WhatsApp group, point new players to. Without permanence, the
product has no *long-term memory*, which means it has no
*long-term meaning*. Year 2 of a society's relationship with
COmodex should let you re-read year 1.

**Mechanics.** Every league, on `end_at`, auto-generates a
**Hall of Fame page** at the URL `/online/legacy/:leagueId`:
- The league poster (theme art if themed, gold-on-black serif name
  otherwise)
- Final standings, podium-styled (1st prominent, 2nd/3rd flanking,
  rest below)
- The winner's avatar + a *"Champion of ___"* line
- A "Season recap" timeline: shocks fired, biggest trades, the
  hero/blow-up of each week
- The equity-curves chart of all members overlaid (so you can see
  who led when)
- A QR code linking back to the league
- The full Power Rankings archive (Feature 7), week by week,
  scrollable

The page is **public-by-default** (the league members can choose
private, but default is public — Strava-style, "your runs are
shareable"). The URL is shareable. The Hall of Fame is indexed under
the society or user's profile so future visitors can see "this is
@marcus, 3rd in Pandemic Week 2026, 1st in Sigma Crew Spring 2026".

**UI/UX.** A single-page scroll. Print-ready CSS (so it screenshots
cleanly). Subtle motion on the podium reveal (Framer Motion).
A "Share" button copying the URL. A "Download as PDF" button for the
ultimate keepsake.

**Benchmark.** Spotify Wrapped's permanent-share page meets
Strava's *Year in Sport* meets a tennis tournament's *Champions
Wall*.

**File paths.** `src/modes/online/LeagueLegacy.jsx` (new);
`src/App.jsx` (add the `/online/legacy/:leagueId` route);
`src/engine/leagueRecap.js` (new — generates the season-recap
narrative); `supabase/migrations` (mark legacy pages as
publicly-readable in RLS); `src/utils/shareImage.js` (new — server
generates an OG-image for social previews).

**Why dramatic.** Gives the product a *long-term memory*. Every
ended league is now a permanent artefact. Year 2 of the society's
membership has a back-catalogue. New members can browse old Halls
of Fame as recruitment material.

**Risk:** low — pure presentation layer once data is captured.
The OG-image generation needs an edge function. **Effort:** M.
**Dependencies:** an end-screen flow that fires reliably at
`end_at` (currently fragile in `LeagueGameView`).

### Feature 9: The Transfer Window

*Once per long-format season, a 24-hour "transfer window" opens —
every player can rebalance their entire portfolio without
penalty, the whole league decides their second-half strategy in
real-time, and the move is visible to all.*

**The problem.** Long-format leagues (30 days, 90 days) have a
mid-season trap: a player who chose poorly on day 1 is locked into
their bad portfolio for the next 89 days, watching the leader
extend their lead with no recourse. They disengage. The league
loses a player. But removing all friction (just let people trade
freely the whole time) erases the *commitment* that gives a 90-day
league weight. The solution is the FPL transfer window pattern: a
*pre-announced moment* where the constraint relaxes, decisions are
visible, and the act of rebalancing becomes a *social event* in its
own right.

**Mechanics.** Configurable per-league at creation: *"Enable
transfer window: off / once mid-season / every two weeks"*. When
on, at the configured tick, a **24-hour window opens**:
- All open positions can be closed at the prevailing mark
- New positions can be opened at zero cost (normally there's a
  small spread cost per trade)
- Position-size caps temporarily lifted
- The window is announced 48h in advance via push and the league
  chat
- The window closes with a *"window closed"* moment, and a
  **window recap card** posts to the chat showing the biggest
  rebalances ("@tom swung from long copper to short oil, all-in")

After the window, the league resumes with members' new portfolios
locked in. The shift in who-leads-after-the-window is one of the
most-screenshotted moments of the season.

**UI/UX.** A countdown banner before the window. During the
window: a *"Transfer Window"* tab overlays the normal trading desk
with reduced-friction UI (one-tap close-all, drag-to-rebalance,
preset templates like "60/40 long energy / short metals"). After
the window: the recap card in chat and a "Window report" entry on
the league timeline.

**Benchmark.** FPL's *wildcard* + the NBA *trade deadline*
spectacle — a discrete moment that the league rallies around.

**File paths.** `src/modes/online/TransferWindow.jsx` (new); `src/
modes/online/LeagueGameView.jsx` (conditional render during window);
`src/engine/leagueTime.js` (extend to schedule windows);
`supabase/migrations` (add `transfer_windows` table); push
notification on T-48h and T-0.

**Why dramatic.** Resurrects disengaged players mid-season. Creates
*two* peak moments per league (start + window) instead of one (start
only). The window itself is a frame for trash-talk and screenshots.

**Risk:** medium — balancing (a too-generous window erases all
commitment, a too-stingy window doesn't matter). Players who miss
the window feel cheated, so timing must be considerate of time zones.
**Effort:** M. **Dependencies:** push notifications, the chat
surface (Feature 4) for the recap card.

### Feature 10: Captain Pick — designate one commodity as your week's lead bet

*Every week, you pick one commodity from your watchlist as your
"captain". P&L on that commodity is multiplied by 2x for the week.
Your captain is visible to the league. The captain reveal at week
start is a small ritual.*

**The problem.** A flat portfolio is a flat narrative. When you're
long five commodities at modest size, no single one is *your* trade
of the week. The league chat has nothing to talk about because no
position is anyone's *signature*. Compare FPL, where everyone's
captain pick is the week's defining identity ("you captained Salah
again?"). A captain mechanic forces commitment, surfaces personality,
and gives the chat a recurring topic ("@kayla captaining gold for
the third week running, classic Kayla").

**Mechanics.** Every Monday at market open, each player selects one
commodity from the league's tradable set as their **captain** for
the week. That commodity's net P&L (long or short) is multiplied by
**2x** when counted toward the player's league equity. The captain
pick is **public** to the league at the moment the market opens
(not before — so there's no copycatting). Captain picks are
trackable historically — you can see *@marcus has captained copper
4 weeks running* — and become part of a player's identity. A
**Captaincy MVP** award goes weekly to the player whose captain
had the highest absolute return (and a "blew up their captain"
counter-award goes to whoever lost most on theirs, for comic
relief). Configurable per-league: off by default in Standard, on by
default in themed leagues. Stackable with the Transfer Window
(window changes your portfolio, captain pick changes your
multiplier).

**UI/UX.** Sunday-night push: *"Pick your captain — market opens
in 12 hours"*. Captain-pick screen is a single-column scroll of
the league's commodities, each with a "Pick" button and the
previous week's price action. Monday-9am reveal: a fullscreen
takeover, each member's captain rendered as a "starting XI"-style
card, side-by-side, gold rim around picks the player chose. Captain
icon persists next to the player's name on the leaderboard all week.

**Benchmark.** FPL captaincy — the single most-discussed weekly
decision in fantasy football, and the reason every Sunday night the
*Fantasy Football Scout* forum lights up.

**File paths.** `src/modes/online/CaptainPick.jsx` (new);
`src/modes/online/LeagueGameView.jsx` (mount the captain banner and
reveal modal); `src/engine/leagueScoring.js` (apply 2x multiplier
on captain commodity); `supabase/migrations` (`captain_picks`
table, week-keyed); `src/modes/online/LeagueLeaderboard.jsx` (show
captain icon next to name).

**Why dramatic.** Imports the most-screenshotted mechanic in
fantasy sports directly into commodities. Forces weekly commitment.
Creates a recurring conversation topic for the league chat. Surfaces
personality (the "always-gold-captain" trader becomes a *type*).

**Risk:** low — purely additive scoring layer. The 2x multiplier
needs balancing (could be 1.5x, could be 3x — depends on volatility
of the league's commodities). **Effort:** S-M. **Dependencies:**
weekly tick / cron, the league chat surface for the captain reveal.

### Feature 11: Mini-tournaments inside leagues — the in-season knockout

*Halfway through a long-format league, the top 4 (or 8, depending on
size) are seeded into a one-week knockout sub-bracket that runs
alongside the regular league. Win it for a bonus prize and a
secondary trophy.*

**The problem.** In a 30-day league, the back half is a slog. The
top players are jockeying for finishing position; the middle is
disengaged; the bottom is checked out. Long-form sport solves this
with *intra-season cups* — the FA Cup runs alongside the Premier
League, an NBA in-season tournament punctuates the regular season.
COmodex's long leagues need the same: a *sub-event* that gives
mid-season meaning to a separate slice of the player base, without
disrupting the main season's pacing or scoring.

**Mechanics.** A league configured for ≥30 days *automatically*
schedules a **Mid-Season Mini-Cup**. At day 15 of a 30-day league
(or day 45 of a 90-day), the league's top-N (N=4 for ≤8-player
leagues, N=8 for larger) are seeded by current rank into a
single-elimination bracket. Each match is a **3-day head-to-head**
within a sub-league context: same market data, same commodities,
private trading — only your match opponent's equity is visible.
Winner advances, loser is out of the Mini-Cup but stays in the
main league. The final is a 4-day head-to-head culminating with
the parent league at the same time. Winning the Mini-Cup awards
a **secondary podium** on the Hall of Fame page and a
distinguishing **silver chip** on your profile, separate from the
main-league trophy. Crucially, you can finish 5th in the main
league but **still win the Mini-Cup**, so it's a *parallel
achievement* — and gives the middle of the table a reason to push
into the top-N before the seeding deadline.

**UI/UX.** A "Mini-Cup bracket" tab appears in the league header
at day 14. The bracket is the same visual language as the Exeter
Cup (Feature 6) but smaller scope. Head-to-head matches render as
two-column "tale of the tape" pages: your equity vs theirs, your
last trades vs theirs, a live ticker of the spread.

**Benchmark.** The NBA's *In-Season Tournament* — a sub-event
inside a longer season that creates a second peak.

**File paths.** `src/modes/online/MiniCup.jsx` (new);
`src/modes/online/LeagueGameView.jsx` (add Mini-Cup tab at day
14+); `src/engine/leagueScoring.js` (compute head-to-head
sub-equity); `supabase/migrations` (`mini_cups`, `mini_cup_matches`
tables); reuse the Cup bracket UI from Feature 6.

**Why dramatic.** Two trophies per long league instead of one.
The mid-table gets a real reason to grind for top-N seeding. The
back half of a 30-day league has *two* parallel races instead of
one fading one.

**Risk:** medium — head-to-head scoring is a different UX from
ranking-against-all, and players might confuse the two. **Effort:**
M. **Dependencies:** Cup bracket UI (Feature 6) is the same
component, so building Feature 6 first reduces cost.

### Feature 12: League roles — Commissioner, Deputy, and the visible hierarchy

*The league creator is a "Commissioner" with elevated privileges
(kick members, restart, schedule extra shocks, edit the league
name). They can promote one member to "Deputy" as a co-admin. Roles
are visible on the leaderboard.*

**The problem.** Right now the league creator and joiners are
mechanically identical post-creation. There is no in-product
recognition of who *runs* the league — no badge, no power, no
ceremony. In real friend groups, the person who created the
WhatsApp group becomes the de-facto organiser; in OSM, league
commissioners are the most engaged players because they *own* the
season. We're throwing away an engagement primitive by treating
all members as equal post-creation.

**Mechanics.** The league's `created_by` user is automatically the
**Commissioner**. They can:
- Promote one member to **Deputy** (a co-admin)
- Edit the league name (but not its config post-start)
- Kick a member who hasn't placed a trade in 5+ days (with a
  warning sent first)
- Schedule one **commissioner shock** per season (pick from a
  menu of pre-baked shocks at a time of their choosing — within
  reason; can't fire 3 shocks in 24 hours)
- Set the league's "house rules" — a freeform text field shown
  on the league header ("No discussing positions in WhatsApp
  during market hours, please")
- Pin a message in the league chat
- Award one **Commissioner's Pick** trophy at season-end (a
  freeform "best newcomer", "most improved", etc.)

Commissioner and Deputy show as a small icon (⚙ for Commissioner,
◐ for Deputy) next to their name on the leaderboard and in chat.
The Commissioner role is *transferable* — they can hand it off
to the Deputy with a one-click promotion.

**UI/UX.** A "Commissioner panel" tab in the league header,
visible only to the Commissioner and Deputy. Inside: the
controls above, plus a member-management table with last-active
timestamps and kick buttons. The role icons render at 12px
beside the user's name everywhere.

**Benchmark.** OSM commissioners + Discord server admins + the
captain's armband in Football Manager — all the same primitive,
all because giving one person a public title creates more
engagement, not less, in the rest of the group.

**File paths.** `src/modes/online/CommissionerPanel.jsx` (new);
`src/modes/online/LeagueGameView.jsx` (conditional render of
panel tab); `supabase/migrations` (add `role` enum column on
`league_members`: 'commissioner', 'deputy', 'member'); RLS policy
updates (only Commissioner can edit name, kick, schedule shocks);
`src/modes/online/LeagueLeaderboard.jsx` (role icons).

**Why dramatic.** Recognises and amplifies the engagement
asymmetry that already exists in any friend-group league. The
Commissioner becomes the *evangelist* — they want to keep it
running, they invite the next league, they own the seasonal
rhythm.

**Risk:** low — additive permissions layer. The Commissioner's
Shock has to be carefully balanced (you don't want them firing
it to advantage themselves; mitigation: the menu is pre-baked
and seed-randomised so the Commissioner picks *timing* not
*content*). **Effort:** S-M. **Dependencies:** none blocking.

### Feature 13: The Pre-Season Draft — pick your commodities like fantasy football

*Before a league starts, members take turns drafting commodities
from the league's roster, snake-draft style. Once drafted, a
commodity is yours alone — only you can trade it in this league.*

**The problem.** Every player in a current league has access to
the same commodities. Strategy convergence is real: in a
five-major league, half the field will be long copper by day 3.
The differentiator collapses to "who timed copper better", which
is mostly luck. A snake-draft pre-season is the cleanest way to
*force* differentiation — every player ends with a unique
portfolio shape, and the post-draft conversation ("you got
*copper*? lucky, I'm stuck with cocoa") is one of the best
group-bonding mechanics in fantasy sports.

**Mechanics.** Optional league mode (toggle: "Draft format" at
creation). When on, before `start_at`, a **draft phase** kicks
off:
- The Commissioner schedules a 30-minute live draft window with
  everyone notified
- Draft order is randomised (or seeded by previous-league rank
  for handicap)
- Snake order (1→8 round 1, 8→1 round 2, etc.) for fairness
- Each player has 90 seconds per pick (auto-pick if they time out)
- Players draft 4 commodities each (configurable)
- Once drafted, *only that player can hold positions in that
  commodity in this league*
- Optional bench: each player drafts 2 extra commodities as
  fallback, only triggerable via a one-time mid-season swap
- Post-draft, every player's portfolio is visibly *different* —
  and the leaderboard becomes a measure of *how well you played
  what you were dealt*, not "who picked the same right thing"

**UI/UX.** A live draft room: video-call-style grid of all
members, current picker highlighted in gold, the available
commodities as draggable chips, a timer counting down. Tap to
pick, drag to bench. Post-draft, each player's roster appears on
their profile card and on the leaderboard expand-row.

**Benchmark.** Fantasy football snake-draft (ESPN, Sleeper) —
the most-loved 90 minutes of the fantasy season. The thing that
*makes* the league.

**File paths.** `src/modes/online/DraftRoom.jsx` (new);
`src/modes/online/CreateLeague.jsx` (add Draft toggle);
`src/engine/leagueDraft.js` (new — snake-order logic, timer,
auto-pick); `supabase/migrations` (`league_drafts`,
`league_draft_picks` tables); realtime via Supabase channels for
the live room; `src/modes/online/leagueApi.js` (joinDraft, pick,
listAvailable).

**Why dramatic.** Forces strategic differentiation. Creates a
high-investment pre-season moment that *bonds the group*. The
draft itself becomes a 30-minute hangout, not just a setup step.

**Risk:** high — live coordinated events have huge UX
complexity (no-shows, time zones, network drops). Recommend a
"asynchronous slow draft" mode (24h per pick) as default and
"live draft" as opt-in. **Effort:** L. **Dependencies:** Supabase
realtime channels (already needed for Feature 4); push
notifications for pick reminders.

### Feature 14: Mid-Season Trade — the wildcard swap

*Once per season, you can call a 1-for-1 trade with another league
member. Offer them one of your positions for one of theirs.
Counterparty accepts or rejects. Visible to the league.*

**The problem.** Even with a Transfer Window (Feature 9) and
Draft (Feature 13), there's no *peer-to-peer* social transaction
in a league. Every trade is between you and the market. But in a
real friend-group game, the most fun decisions are the ones that
involve *another human*: "I'll give you my Tom for your Ben in
FPL, deal?" That negotiation, the texting back-and-forth, the
sealed handshake — it's a social ritual that pure market trading
can't replicate.

**Mechanics.** Each player gets **one Mid-Season Trade voucher**
per league. To use it:
- Pick a position in your portfolio (size + commodity)
- Pick a target league member
- Pick one of *their* positions (the leaderboard exposes each
  player's positions if the league is *Open Portfolio*, hides
  them if *Blind*)
- Send a trade proposal: "I offer you my +2.5x copper position
  for your -1.5x gold position"
- They have 24 hours to accept, reject, or counter-offer
- On accept: positions swap at the prevailing mark, both sides
  realised P&L is settled, voucher consumed for both players
  (so the counterparty also burns their wildcard accepting)
- The trade posts as a **trade card** in the league chat: *"@kayla
  ↔ @marcus: copper for gold. Both took the chance."*
- If both players are in a 3-player league or smaller, trades are
  disabled (too coordinative)

Optional: a "Trade Block" tab where players publicly list
positions they're willing to swap, like a marketplace.

**UI/UX.** A "Propose Trade" CTA on every other player's
position row in the expanded leaderboard. Trade proposal modal
is a tale-of-the-tape comparison: their position's metrics, yours,
the implied net P&L delta if accepted. Notifications fire on
proposal received and accepted.

**Benchmark.** FPL wildcard + Madden franchise trade negotiation
+ Settlers of Catan's "anyone want sheep" — peer-to-peer
bargaining as social glue.

**File paths.** `src/modes/online/TradeProposal.jsx` (new);
`src/modes/online/TradeBlock.jsx` (new optional tab);
`src/modes/online/LeagueLeaderboard.jsx` (add "propose trade"
CTA); `src/engine/leagueTrades.js` (new — settlement logic);
`supabase/migrations` (`peer_trades` table with state machine:
proposed/accepted/rejected/cancelled/expired); push notifications.

**Why dramatic.** Adds peer-to-peer transactional surface, the
most-loved mechanic in fantasy sports. Generates chat content
("did you see @tom rejected my offer?"). Creates a second
strategic layer (do I trade with the leader to hurt them, or with
the cellar-dweller to help them and make the race closer?).

**Risk:** high — pricing fairness is hard (the mark-to-market on
both sides must be honest; collusion possible if two friends
help each other). Cap to one voucher per player to limit damage.
**Effort:** M-L. **Dependencies:** chat surface for trade cards,
push notifications.

### Feature 15: Rivalry Auto-Detection — the algorithmic storyline

*The system watches every league and identifies emerging rivalries
(two players consistently within 1% of each other, or two players
making opposing bets on the same commodity). Once detected, the
rivalry is surfaced as a named storyline in Power Rankings and the
league chat.*

**The problem.** Sports narratives are *always* about rivalries.
Federer-Nadal. Lakers-Celtics. The Ashes. Even in friend-group
games, the rivalries emerge organically — but the product
currently does nothing to *amplify* them. A great rivalry going
unnoticed by the system means the players themselves have to
notice it and talk about it, which most won't unless something
draws their eye. An algorithm that *names* the rivalry — *"It's
@kayla vs @marcus week 3. They've traded the lead four times."* —
gives every league its own ongoing soap opera.

**Mechanics.** A daily job scans every active league and computes
**rivalry scores** between every pair of members based on:
- Position closeness (how often they've been within 1.5% of each
  other in equity)
- Lead trading (how many times the rank has swapped between them)
- Opposing bets (when one is long X and the other is short X)
- Captain-pick clashes (both picked the same commodity in
  opposing directions for the week)

The top 1–2 rivalries per league cross a threshold and get
*surfaced*. Each promoted rivalry becomes a **named storyline**
with auto-generated copy: *"The Marlowe-Kayla derby — three lead
changes in five days, and Kayla's captaining cocoa for the third
time this week to widen the gap."* The storyline appears on the
Power Rankings page (Feature 7), as a pinned card in the league
chat, and as a sticky banner at the top of the leaderboard during
high-volatility moments. Resolved at season end with a
"Rivalry victor" callout in the Hall of Fame.

**UI/UX.** A "Rivalry of the Week" card on the league landing.
The two faces side-by-side, gold-rim around whoever's currently
ahead, a sparkline of the spread between them, a tap-to-expand
showing the head-to-head history.

**Benchmark.** ESPN's *Storylines feed*, *F1's Drive to Survive*
treatment of teammate feuds, the way the *Athletic* will name a
matchup ("Klopp-Pep Round 27") to package the drama.

**File paths.** `src/engine/leagueRivalries.js` (new — detection
algo); `src/modes/online/RivalryCard.jsx` (new component);
`src/modes/online/LeagueGameView.jsx` (mount as sticky banner
when active); `supabase/migrations` (`rivalries` table); daily
cron job for detection.

**Why dramatic.** Imports the single most-powerful narrative
device in sport (the rivalry) into a friend-group commodities
game. Names the drama the players are already living. Turns
"close standings" into "soap opera".

**Risk:** low-medium — algorithmic naming has to feel earned, not
forced; thresholds need tuning. **Effort:** M. **Dependencies:**
Power Rankings infra (Feature 7), chat surface (Feature 4).

### Feature 16: Real-Time Co-Trading — the chart is alive

*During high-volatility moments (shock fires, captain reveal, the
last 30 minutes of league close), the league enters "Live mode" —
every member's trades render in real-time on a shared chart, with
live audio commentary auto-generated by the system.*

**The problem.** Trading currently happens in private. Your trade
fires; nobody sees it. The market moves; nobody knows you moved
with it. Even in a league, members are *next to* each other on a
leaderboard, not *with* each other in the action. The mode wants to
feel like a Twitch stream of your friends competing live, but it
feels like a Google Doc of standings. Co-presence — the sense that
*your friends are at the desk right now* — is the missing
multiplier between "I'll check it later" and "I have to be there".

**Mechanics.** During trigger moments, the league enters a 60-minute
**Live Window**:
- The league view switches to a **shared chart canvas** showing all
  members' positions as labelled dots overlaid on the commodity
  price chart
- When any member places a trade, a brief animation fires for all
  spectators: a coloured trail from their avatar to the chart point,
  the trade size as a chip, a sound effect
- A **commentary box** auto-generates one-line takes: *"Marlowe
  doubles down on copper at $4.22 — riskier than the rest of the
  field."*
- A **live chat** ticker runs along the bottom (extends Feature 4)
- Member presence dots show who's actively watching (green) vs
  passive (grey)

Live Windows trigger automatically around: every Captain Pick
reveal (Mon 9am), every Mid-Season Shock (T-30min through T+30min),
the final hour of any league close, the Cup Final round. They can
also be Commissioner-triggered (one per season).

**UI/UX.** Full-screen shared chart with multiplayer cursors.
Member avatars float along the edges, animating in to drop a trade
point. Audio is opt-in (a "🔊" toggle in the corner) — when on,
a calm financial-radio voice reads the commentary lines (a tasteful
TTS, like the Bloomberg Surveillance voice, not a video-game
announcer).

**Benchmark.** Twitch's "drops" + Stake.com's *live multiplayer
games* + the way a sports broadcast adds commentary layers to a
live event. *Not* a video game streamer — a *calm financial
broadcast*.

**File paths.** `src/modes/online/LiveWindow.jsx` (new);
`src/modes/online/SharedChart.jsx` (new — D3 chart with
multiplayer overlays); `src/engine/liveCommentary.js` (new —
templated commentary generator); Supabase realtime channels for
trade fan-out; TTS via the Web Speech API (free) or ElevenLabs
(paid, future).

**Why dramatic.** Co-presence. Turns the most-watched moments into
*events* with multiple humans actively present. The product
suddenly has a *liveness* it never had. Screenshots taken during
Live Windows are different in kind from any other screenshot the
product produces.

**Risk:** high — real-time multiplayer rendering, latency,
moderation, the TTS audio (if it sounds gimmicky, kills the
prestige). Recommend starting with just the visual layer, audio
in v2. **Effort:** L-XL. **Dependencies:** Supabase realtime,
chat (Feature 4), Captain Pick (Feature 10).

### Feature 17: Profile Badges — the trader's lapel

*Every league-defining moment leaves a permanent badge on your
profile. The badges are visible to everyone, stack across seasons,
and become your in-app reputation.*

**The problem.** A player's profile is currently a blank slate.
No memory of the 14 leagues they've played, the 3 Cup runs,
the captain-of-the-month they won in March. Player history is
trapped in individual league pages. There's no aggregated
identity. Without a profile that *says who you are*, the product
has no longitudinal sense of *you*; new players have nothing to
look up to; old players have nothing to show off. Badges are the
cheapest and most-loved primitive for solving this in every
multiplayer product.

**Mechanics.** ~40 badges across categories:

- **Trophy badges** (1st/2nd/3rd in a league, with the league's
  poster art baked in)
- **Format badges** ("Speedrun specialist" for 3+ Speedrun wins,
  "Last Man Standing — undefeated" for an LMS perfect run)
- **Streak badges** ("Five-week leader" for being top of a league
  for 5 consecutive weeks)
- **Story badges** ("Survived the Shock" for being top-half on
  a shock day, "Window flip" for moving from cellar to podium
  via a Transfer Window, "Captain hero" for the league's
  best-performing captain pick three weeks running)
- **Society badges** ("Exeter Cup Champion 2026", "Exeter Cup
  Finalist 2027", "Exeter Top-10 Annual")
- **Behaviour badges** ("Commissioner of 5 leagues",
  "Trash-talker of the year" awarded by chat reactions)

Badges render on the profile in a glass-display style grid (gold
rims for trophies, silver for finalists, bronze for participants).
They appear next to your name on every leaderboard (the top 2 or
3 most-prestigious). Hover reveals the badge story.

**UI/UX.** A dedicated `/profile/badges` page, scrollable
collection wall. Newly-earned badges fire a celebratory toast
on login. The leaderboard rendering of "top badges" is subtle —
small glyphs, no clutter.

**Benchmark.** Strava trophies + Duolingo achievements + the
PlayStation trophy collection — universally-loved cross-session
reward system.

**File paths.** `src/modes/online/ProfileBadges.jsx` (new);
`src/engine/badgeEngine.js` (new — detection rules per badge);
`supabase/migrations` (`badges`, `user_badges` tables);
`src/modes/online/LeagueLeaderboard.jsx` (render top 2 badges
next to each name).

**Why dramatic.** Cross-league identity. Every league now *adds
to your story* rather than being a discrete event. Profile becomes
a thing you decorate, defend, brag about. Year 2 of the society
has visible elders whose lapels glitter.

**Risk:** low — purely additive. Risk is *inflation* (too many
badges devalue all of them); recommend strict scarcity rules and
no auto-mint on participation. **Effort:** M. **Dependencies:**
many features above (each badge requires its source event), but
the badge *engine* itself can ship first with a starter set.

### Feature 18: Shared Portfolio Mode — partners, not just players

*Two friends pair up as a single league entry. They share a
portfolio, both can trade, both see each other's moves in
real-time, and they're ranked as one. Splits the experience between
coordination and chaos.*

**The problem.** A friend who wants to *learn* by watching a more
experienced friend has no path in. They can join the same league
but they're separately ranked, separately portfolio'd, and the
experienced friend has no real reason to help — it just makes the
race closer. A *shared portfolio* mode turns a one-on-one
relationship between two friends into the actual unit of play.
Together they figure it out, together they win or lose, and the
"I can't believe you sold copper while I was at lunch" texts
become a feature of the game.

**Mechanics.** A league-creation toggle: *"Allow pair entries"*.
When on, members can join solo OR as a pair (each pair has one
captain who initiates and one invitee who accepts). A pair:
- Shares one $50k starting balance
- Both members can place trades; each trade is attributed to whoever
  placed it but the P&L hits the shared book
- Sees a real-time activity log: *"@kayla bought 1.5 lots copper —
  3 minutes ago"*
- Is ranked as one entity on the leaderboard with both names
  ("Kayla + Marcus")
- Cannot exceed shared position caps (so one half-of-pair can
  *blow up* the shared book if they're reckless — and the chat
  about that is the point)
- Optional: a "consult" tool, a one-tap *"I'm thinking of doing
  X — what do you think?"* notification to the partner, with their
  yes/no/maybe response.

Trophies and badges awarded to *both* members of the pair, with
"won as a pair" annotation.

**UI/UX.** A pair's leaderboard row is a double-avatar with both
names. The trading desk shows whichever partner is most recently
active in the upper-right corner ("Marcus is at the desk"). A
"partner activity" rail next to your own trades.

**Benchmark.** *Overcooked* (co-op chaos that bonds friends),
*Heads Up* (shared score on a phone), *bridge* (two players play
as one side at the table).

**File paths.** `src/modes/online/PairEntry.jsx` (new — pair
formation flow); `src/modes/online/LeagueGameView.jsx` (conditional
pair rendering); `supabase/migrations` (add `pair_id` to
`league_members`); `src/modes/online/leagueApi.js` (createPair,
inviteToPair); Supabase realtime for shared portfolio sync.

**Why dramatic.** A genuine new mode-within-mode. Coordination
problems become content. The "shared bank account chaos" is
hilarious narratively. Opens the product to *mentor-apprentice*
dynamics inside the society (the third-year carries the fresher
through their first Cup run, both names go on the trophy).

**Risk:** medium — pair UX is intrinsically more complex (race
conditions, position caps shared, settlement). Limit to specific
league formats initially (Standard only, no Speedrun no LMS).
**Effort:** L. **Dependencies:** Supabase realtime, the chat
surface, badge engine.

### Feature 19: Handicap System — keep the races close

*Players with strong recent track records start their next leagues
with a small equity penalty; weaker players start with a small
bonus. The races stay close, the strong stay challenged, and the
weak don't quit.*

**The problem.** Skill inequality kills friend-group games. In a
"Maths Department" 4-person league, if Marcus has been trading for
12 months and Kayla joined yesterday, the race is over by day 3 —
Marcus wins, Kayla quits, the league dies. *Some* product needs to
intervene. Most great friend-group games handle this implicitly
(FPL via captain choices and randomness, golf via the handicap
system, every casual board game via house rules). COmodex needs an
explicit version because the simulation isn't random enough to
self-balance.

**Mechanics.** Every player has a hidden **strength rating**
computed from their last 5 league finishes (final rank ÷ league
size, decayed by recency). On league entry, the system computes
each member's strength and applies a **starting-equity adjustment**:
- Strongest player in the league starts at -10% equity ($45k vs $50k
  baseline)
- Weakest player starts at +10% ($55k)
- Middle ranks scale linearly between

Adjustments are:
- **Opt-in per league** (Commissioner toggles "Handicap: on" at
  creation; default off for sponsored, default on for friend
  leagues with >3 players)
- **Visible to everyone** (the leaderboard shows the adjustment
  next to starting equity)
- **Capped at ±15%** (so it's a nudge, not a re-balance)
- **Disabled in the Exeter Cup Final** (the final is meant to be
  pure)

**UI/UX.** A "Handicap" chip on each player's leaderboard row
showing the adjustment ("−8% starting"). On the pre-league screen,
each member's starting equity is shown with the rationale: *"You're
top-rated in this league — you start at $45k. The race stays
close."*

**Benchmark.** Golf handicap, Mario Kart's rubber-banding (but
visible and consensual), the ELO-based matchmaking in chess.

**File paths.** `src/engine/handicap.js` (new — strength rating
+ adjustment); `supabase/migrations` (`player_strength` table,
rebuilt nightly); `src/modes/online/CreateLeague.jsx` (handicap
toggle); `src/modes/online/LeagueLeaderboard.jsx` (show adjustment
chips).

**Why dramatic.** Solves the single biggest reason friend-leagues
collapse (the runaway leader). Keeps weak players engaged.
Maintains seasonal challenge for strong players. Makes the product
*re-playable* by inverting the skill premium into a structural
balance.

**Risk:** medium — strong players hate handicaps if they feel
arbitrary. Mitigation: make the rating *visible*, the math
*explainable*, the toggle *opt-in*, and the Cup *handicap-free*.
**Effort:** S-M. **Dependencies:** historical-league data (so the
system needs ≥30 days of league history to be meaningful — pre-launch
it just defaults all players to neutral).

### Feature 20: Blind League — P&L hidden until the end

*A league mode where positions are visible but P&L is hidden for
every player except yourself. You can see *what* everyone is
trading but not *who's winning*. The leaderboard reveals only at
the end. Trust your gut, not the scoreboard.*

**The problem.** The leaderboard creates "leaderboard chasing" —
players who are currently 2nd over-extend to try to overtake 1st,
players who are 7th go all-in trying to climb. Strategy becomes
*reactive* rather than *fundamental*. A Blind League removes that
feedback loop and forces players to trade their actual thesis,
trusting that good fundamentals will rank well at the end. It's
also the format that mimics *real* fund management — most fund
managers can't see their peers' P&L day-to-day.

**Mechanics.** A league-creation format option: **"Blind League"**.
When chosen:
- The leaderboard hides everyone's equity (yours is still visible
  to you)
- Members still see each other's *positions* (so social trading
  signals still flow — but the *outcome* is hidden)
- Power Rankings (Feature 7) still publish, but with rank chips
  shuffled and equities blank
- Captain Picks (Feature 10) still reveal as normal
- All P&L numbers are revealed dramatically at `end_at` with a
  full *"The leaderboard, revealed"* moment — the names render
  one by one, bottom up, in a staggered animation, building to
  the winner reveal at the top
- The Hall of Fame entry (Feature 8) gets a special "Blind League"
  badge

**UI/UX.** The leaderboard renders as a list of avatars with
"???" where equity would be. The final reveal is a 90-second
animated sequence: spotlight, drumroll (visual not audio),
name-by-name reveal from 8th to 1st, gold-confetti for the winner.
The most-screenshottable moment in any league format.

**Benchmark.** *The Traitors* reveal mechanic + a closed-bid auction
+ *The Masked Singer* — the format where hidden information makes
the reveal a *spectacle*.

**File paths.** `src/modes/online/CreateLeague.jsx` (Blind toggle
in Format); `src/modes/online/LeagueLeaderboard.jsx` (conditional
hide of equities); `src/modes/online/BlindReveal.jsx` (new — the
end-screen reveal sequence); `src/engine/leagueScoring.js` (no
change, just gates the read); RLS policy ensures clients can't
fetch others' equity directly during the season.

**Why dramatic.** Inverts the entire UX assumption. Creates the
single most-anticipated end-screen of any league format. Forces
*conviction* trading. Adds a new dimension to the format mix that
isn't just a numerical variant of Standard.

**Risk:** low-medium — the format needs to *not* feel like a
gimmick; the reveal needs to be genuinely good UI. Some players
will hate not seeing rank during the season (it's anti-feedback);
mitigation: ensure it's an opt-in format, not a default. **Effort:**
S-M. **Dependencies:** scoring engine refactor to enforce
server-side privacy.

### Feature 21: The Society Committee as Featured Curator — rename to "Featured"

*Rename "Sponsored Competitions" to "Featured" and put the Exeter
Commodity Trading Society's committee in the curator seat. They
publish a featured contest every Monday, branded with the society's
crest, with prizes the committee actually arranges (a year's free
ticket to the formal, a coffee with the visiting hedge-fund
speaker).*

**The problem.** The current "Sponsored" surface is a Potemkin
village — three mocked brand cards (Bloomberg, IG, ICE) that have
no real sponsor behind them. The naming promises a sponsor
relationship the product can't deliver, and worse, it positions
the surface as *commercial* (corporate brands, prize money) when
the actual audience is *a university society* (peer recognition,
in-jokes, low-stakes social trophies). The word "Sponsored" is
selling a thing we don't have. The word "Featured" describes a
thing we *do* have — curated leagues the community can trust
because the committee picked them.

**Mechanics.** Rebrand the entire surface from
`SponsoredCompetitions.jsx` to `FeaturedLeagues.jsx`. The first
"sponsor" is the **society committee itself** — the page header
shows the society crest, the curator's name ("Curated by Eleni,
Society President"), and a one-line editorial intro ("This week
we're running a Pandemic Week sprint — three days, energy only,
shocks on. Top three split the formal-ticket bursary."). The
data model already supports it: `sponsor` is a `jsonb` field on
the `leagues` table, so a society-curated league is just a sponsor
record with `{name: "Exeter CTS Committee", logo_url: "/society-
crest.png", prize: "Formal ticket bursary"}`.

Later, when real external sponsors arrive (Bloomberg, IG, the
investment bank that recruits at Exeter), the committee's leagues
sit alongside them as the *trust-building anchor*. New players
trust a society-curated league before they trust a Bloomberg one,
because the society *is* their community.

**UI/UX.** A two-tier visual hierarchy: the society committee's
"This Week" league is the hero card at the top (large, centred,
the society crest framed in gold). External sponsor cards (when
they exist) render below in a grid. Curator name + photo on each
card.

**Benchmark.** Letterboxd's *Editor's Picks* + the *New York Times
Cooking* recipe-of-the-week — a *named human* curates, the
authority comes from their taste, the relationship is editorial
not transactional.

**File paths.** `src/modes/online/SponsoredCompetitions.jsx` →
rename to `FeaturedLeagues.jsx`; `src/modes/online/mockData.js`
(replace fake sponsor seeds with one society-committee seed);
`supabase/seeds/society_featured.sql` (new — actual seed of the
committee's recurring weekly slot); `src/modes/online/
OnlineCompetitiveMode.jsx` (rename references).

**Why dramatic.** Reframes the entire fourth region of the
product from "uncomfortable fake brand" to "trusted community
curation". Solves the "Bloomberg won't actually sponsor us in v1"
problem by replacing the empty seat with the *one entity that
would actually do it*. Makes the society's real-life leadership
visible *inside* the product.

**Risk:** very low — it's a rename + a re-seed. The risk is
*political* (the society has to actually want to curate, and the
committee has to coordinate the prize). Mitigation: lightweight
prize ("featured-curator badge" on the winner's profile), real
prize handled offline. **Effort:** XS-S. **Dependencies:** none.

### Feature 22: The Daily Featured Contest — Wordle for finance

*Every day, one tiny featured contest. Same setup for every
player. Same starting cash, same commodities, same seeded market.
24 hours to play. One trade per day. Leaderboard global, leaderboard
society-only, leaderboard friends-only. Share your card.*

**The problem.** Most COmodex players will not have 30 minutes
today. They'll have 90 seconds at the bus stop, 3 minutes in the
queue at Pret, 5 minutes before lecture. The product currently has
*no surface* for that scale of session. Career is too deep, Tycoon
is too ambient, leagues require commitment, sponsored contests are
7-day. There's a missing primitive: the *daily ritual*. Every
hugely-engaged consumer product has one (Wordle, NYT Connections,
Duolingo daily, Strava activity-of-the-day). It's the engagement
spine that keeps people opening the app *every day* even when
their bigger sessions are weekly.

**Mechanics.** A **Daily Featured Contest** at the top of the
Featured Leagues page:
- Same seeded market for every player worldwide (a single shared
  RNG seed for the day, like Wordle's daily word)
- $10k starting cash, 3 commodities visible (a different rotating
  selection daily — "Today's market: copper, oil, gold")
- Player has **one trade** to place (one direction, one size,
  one commodity) within a 24-hour window
- Market resolves at 00:00 UTC the next day
- P&L ranks you on a **global leaderboard** (everyone who played
  today)
- Plus **society leaderboard** (your university)
- Plus **friend leaderboard** (people in your friends-of-friends
  graph from Feature 5)
- A **shareable card** auto-generates with your result, ranking, and
  a one-line editorial — *"Eleni played 12% long copper at 09:14
  GMT, finished 1,247th of 4,891. Yesterday's rank: 89th."*
  Spoiler-blocked emoji-grid format (à la Wordle's green/yellow
  squares — here, gold/grey arrows showing your direction relative
  to optimal).

**UI/UX.** A single-card surface, the daily contest at the very
top of the Online landing, always visible. Tap to enter, simple
"long X / short Y, size Z" form, one tap to submit. Result-screen
animation at midnight reveals your finish. Share button copies the
card to clipboard (text + image).

**Benchmark.** *Wordle* + *NYT Connections* + *GeoGuessr daily
challenge*. The single most engagement-creating UX pattern of the
last five years.

**File paths.** `src/modes/online/DailyContest.jsx` (new — the
landing card and entry flow); `src/modes/online/DailyResult.jsx`
(new — the result card and share); `src/engine/dailyMarket.js`
(new — daily seeded market generator, runs once at 00:00 UTC);
`supabase/migrations` (`daily_contests`, `daily_entries` tables);
`supabase/functions/daily-contest-init/index.ts` (edge function
runs at 00:00 UTC to set the day's seed); `src/utils/shareCard.js`
(generate the shareable card as PNG).

**Why dramatic.** Adds the *daily ritual* the product is missing.
Lifts daily-active-users dramatically (Wordle-shape engagement, not
weekly-league shape). Generates a continuous social-sharing surface
(every player who plays today is a vector). Pairs perfectly with
the society leaderboard for daily society-bonding.

**Risk:** medium-low — needs strict server-side seed control (no
client-side random) to ensure fairness. The "one trade" simplicity
might feel too thin for engaged players; ensure deeper leagues
remain the headline. **Effort:** M. **Dependencies:** edge
functions for the daily cron, sharing infra.

### Feature 23: Top Society Leaderboard — university-vs-university

*A global leaderboard that aggregates every society's daily
contest performance + Cup finishes + league wins, ranking
*universities* against each other. Exeter vs Bristol vs LSE.
Every member's play counts toward their society's standing.*

**The problem.** The Exeter Commodity Trading Society is the
launch market, but the product has roadmap ambitions beyond Exeter
(LSE Investments Society, Cambridge Finance Society, Imperial
Quant Fund). When those societies join, there's no *inter-society
competition*. Every society is a closed garden. But the best way to
get LSE's society fired up is to tell them *"Exeter's beating
you"*. University rivalries are *real* (varsity matches, the boat
race, every uni-league sport) and they're the most reliably
*motivating* social structure in a UK university calendar. A
top-level leaderboard turns COmodex from a per-society tool into
an *inter-society arena*.

**Mechanics.** A **Top Societies** page (linked from the Online
landing): a tall scrollable leaderboard with each society's
**aggregate score** for the current term:
- Sum of every society member's **Daily Contest finish points**
  (1st = 100pts, 100th = 10pts, etc.)
- Plus league-finish points (winning a 8-player league = 40pts,
  finishing 5th = 10pts)
- Plus Cup-finish multipliers (Cup Champion = 500pts, finalist =
  250pts)
- Normalised per-member (otherwise the largest society always wins
  by volume): score ÷ √members, to reward both depth and
  participation

The leaderboard refreshes nightly. Each society's row expands to
show its **top contributors** (the members carrying the standing),
a **delta-vs-last-week** chart, and an **upcoming derby** ("vs
Bristol CTS, term ends in 14 days"). Each member sees their own
*contribution* toward their society's score on their profile
("Your contribution this term: 1,247pts — 8th in your society").
A termly **Inter-Society Trophy** is awarded to the term's #1
society, with all members of that society earning a *"Term
Champion"* profile badge.

**UI/UX.** Top-level page with a hero list of crests, ranked,
gold-rimmed top-3. Tap a society → its full member breakdown,
recent league results, captain of the term. The Exeter crest
animates if you're Exeter (small *home-side* flag). Mobile-first:
the top-3 collapse to a single hero card.

**Benchmark.** University Varsity rivalries (Oxbridge boat race,
US college football rankings), the *Wired* coverage of UK
*University Challenge*, the way the Premier League ranks clubs
that fans identify with.

**File paths.** `src/modes/online/TopSocieties.jsx` (new);
`src/engine/societyScoring.js` (new — aggregation logic);
`supabase/migrations` (add `society_id` to users + `societies`
table with crest, name, university); nightly cron in edge
functions; `src/modes/online/ProfileBadges.jsx` (Term Champion
badge category).

**Why dramatic.** Lifts the product from "society-internal tool"
to "inter-society arena". Creates real-world friction (the kind
that wins SU competitions, the kind that goes on a society's
year-in-review presentation) without ever asking the player to do
anything different. *Every game they already play* now also
contributes to their society's standing. Multiplies the value of
existing engagement by 10x at zero new effort cost to the player.

**Risk:** low — additive aggregation layer. Real risk is
*scale*: it needs ≥3 universities live before the page is
interesting, otherwise it looks empty. Mitigation: launch with
just Exeter visible + "More societies joining soon" + the
society's internal leaderboard as the primary view. **Effort:** M.
**Dependencies:** the `societies` table (shared with Feature 6),
the Daily Contest (Feature 22), badge engine (Feature 17).

### Feature 24: Deep-Link League Invites — share a URL, not a code

*Replace the 6-character invite code with a shareable URL. Send
the URL in WhatsApp, the recipient taps once, lands directly in
the league preview, taps Join, they're in. No code-copying, no
typo errors, no "wait what's the code again".*

**The problem.** The current join flow is: creator generates a
6-character code, screenshot or types it into WhatsApp, recipient
opens COmodex, navigates to Online → Join, copies the code,
pastes it in, taps Join. Six steps where there should be two.
Every friction step loses ~20% of recipients (industry-standard
funnel decay). On a 4-friend league, that's the difference between
"all 4 join" and "2 of 4 join and the league dies before it
starts". The deep-link is the single highest-ROI improvement to
the join funnel and it costs almost nothing.

**Mechanics.** Every league exposes a **deep-link URL** at
creation: `comodex.app/join/AB12CD` (or similar). The URL can be:
- Tapped from WhatsApp / iMessage / email — opens the app (PWA)
  or web (if not installed) directly into the league preview
- Shared via the native iOS/Android share sheet
- QR-coded (rendered as a tap-target on the league card) for
  in-person sharing
- Universal-link configured so iOS/Android open the installed PWA
  rather than the browser fallback

The deep-link **preserves the join intent through the auth flow**
— if the recipient isn't logged in, they go through auth and land
*back* in the league preview, not at the home page. The preview
page shows the league's name, members, theme, configuration, and
a single big "Join" button. One tap to join (assuming under the
3-league cap; otherwise prompts which league to leave first).

Optional: **expiry on the link** (creator can set "link valid for
24h" or "link valid for 5 joins" to keep small leagues from going
public).

**UI/UX.** The Create Confirmation screen now leads with a
**Share** primary CTA (native share sheet, copies the URL + a
nice preformatted message *"Eleni invited you to The Maths
Department — tap to join"*). The 6-character code remains as a
*secondary* option ("or share the code: AB12CD") for in-person
sharing.

**Benchmark.** Slack workspace invite URLs, Discord server invite
links, Calendly meeting URLs — the *expected* invitation primitive
in 2026 social products.

**File paths.** `src/modes/online/CreateLeague.jsx` (post-create
share UI); `src/App.jsx` (deep-link route `/join/:inviteCode`);
`src/modes/online/JoinLeague.jsx` (refactor to accept inviteCode
from URL params); `public/manifest.json` (PWA universal-link
config); `src/state/authContext.jsx` (preserve return URL through
auth flow); meta tags for OG-image preview when the URL is shared
to chat apps.

**Why dramatic.** Fixes the highest-friction step in the entire
product's growth funnel. The cost is one route, one share-sheet
call. The benefit is a measurable lift in join-rate per invite
sent. This is the single most-important growth feature in the
list.

**Risk:** low — well-trodden pattern. Universal-link config can
be fiddly on iOS Safari (PWA limits) but the web fallback always
works. **Effort:** S. **Dependencies:** auth-return-URL handling
in the auth context, OG-image generation (shared with Feature 8).

### Feature 25: End-of-League Cinematic — the screenshot you take

*When a league ends, instead of just freezing the leaderboard, the
app plays a 60-second cinematic recap: spotlights on the podium,
montage of the season's hero trades, the editorial line of the
season, the trophy lift. A single page worth screenshotting and
sending to the group chat.*

**The problem.** The current end of a league is a fade-to-empty.
The clock hits zero, the equity freezes, the leaderboard locks,
and... that's it. There's no *ceremony*. No trophy lift. No
"thank you for playing", no "here's how it ended", no piece of
visual content you'd want to send to the WhatsApp group. The
end of a 14-day league is the moment most likely to generate a
viral moment — and we're currently squandering it with a static
page. The Hall of Fame (Feature 8) is the *archive*; the
cinematic is the *event*.

**Mechanics.** When `now() ≥ end_at`, the league enters
**Cinematic Mode** for all members:
- Auto-plays on next league view open (or push-notified if not
  open: *"The Maths Department final results are in — tap to
  watch"*)
- A 60-second sequence in five beats:
  1. **0–10s:** league name, theme poster, "Season closed" stamp
  2. **10–20s:** podium reveal — 3rd, then 2nd, then 1st spotlit
     in sequence with a sound (winning needs *audio* drama),
     trophy / medal animation per place
  3. **20–35s:** "Moments of the season" montage — 3-4 cards
     auto-shuffled from the league's biggest trades, the
     rivalries, the shock, the captain hero
  4. **35–50s:** editorial line — a one-paragraph season-summary
     in serif, written by the templated generator and tuned to
     the league's shape ("The Maths Department closed with the
     tightest finish since the Spring '26 league — Marlowe
     winning by 0.4% after a captain pick that paid off in the
     final hour")
  5. **50–60s:** the winner's avatar, in gold, holding the
     trophy, with a "Champion of [league name]" caption, ready
     to be screenshot-shared
- The cinematic is *skippable* (tap = skip to the Hall of Fame
  page) but auto-plays by default
- After the cinematic, the player lands on the Hall of Fame page
  (Feature 8) which is the permanent archive

**UI/UX.** Full-screen takeover (covers the league view entirely).
Black background, gold serif typography, Framer Motion sequencing.
Audio is opt-in (a tasteful piano-and-strings motif, not
video-game fanfare) but the visual works silent. On the final
frame, two CTAs: "Save image" (downloads the winner-frame as a
shareable PNG) and "Continue" (to Hall of Fame).

**Benchmark.** Spotify Wrapped's animated reveal sequence + the
F1 podium ceremony + the *Apple Year in Apps* recap + every
Strava end-of-year video — the genre of *auto-generated personal
cinematic moments* that defines modern engagement marketing.

**File paths.** `src/modes/online/LeagueCinematic.jsx` (new — the
sequencer); `src/modes/online/LeagueGameView.jsx` (trigger when
end_at reached); `src/engine/leagueRecap.js` (extends — generates
the editorial line, picks the montage cards); `src/utils/
cinematicFrames.js` (frame-by-frame Framer Motion specs);
`src/utils/shareImage.js` (winner-frame PNG export); audio assets
in `public/audio/` (small, royalty-free).

**Why dramatic.** Converts the end-of-league moment from a
non-event into the *most-shared 60 seconds of the product's
season*. Generates an artefact every player wants to post. Closes
the loop on the "screenshot success metric" — the cinematic *is*
the screenshot. This is the feature that makes the season feel
*finished* in the way no spreadsheet ever can.

**Risk:** medium — production polish matters enormously here (a
bad cinematic is worse than no cinematic; cheesy is fatal).
Recommend hiring a motion designer for one week to nail the
specific sequence. The audio asset choice is critical (royalty
issues, prestige fit). **Effort:** L. **Dependencies:** Hall of
Fame (Feature 8), recap engine, shareable PNG infra.

---

## Section 4 — Player Journey: The Maths Department

This is what a season looks like for four Exeter second-year maths
undergraduates — Eleni, Marcus, Kayla, Tom — across one 30-day
"Pandemic Week" themed league. The features above compose into a
lived experience, not a feature list. The point of this section is
to show how the pieces *interlock*.

### Sunday before kickoff — the founding

Eleni gets the idea in the SU café Sunday afternoon. She opens
COmodex on her phone, taps **Online** → **Create league**, sees the
**Themes carousel** (Feature 1), swipes left twice, taps *Pandemic
Week*. The configurator pre-fills: 30 days, Energy + Metals, shocks
on, captain pick on, handicap on. She names it *"The Maths
Department"*, taps Create. The share screen pops with a **deep-link
URL** (Feature 24). One tap, native share sheet, *"Eleni invited
you to The Maths Department"* drops into the maths group chat with a
nice OG-image preview. Three taps from Marcus, Kayla and Tom — all
three are in by 9pm. Eleni is the **Commissioner** (Feature 12); she
promotes Marcus as Deputy because he plays the most. League starts
00:00 GMT Monday.

### Week 1 — the captain reveal, the first rankings

Monday 9am, every member's phone buzzes: *"Pick your captain — market
opens in 12 hours"* (Feature 10). Kayla picks copper, Marcus oil,
Eleni cocoa, Tom (last-minute, in lecture) gold. The market opens.
Equities start moving. The **handicap system** (Feature 19) has Eleni
starting at $46k (she's done a Speedrun before), Tom at $54k (his
first league). Wednesday morning, every member's app shows the
**Power Rankings** (Feature 7): *"Eleni leads after a strong cocoa
captain. Kayla second, Marcus fading on a copper short."* Thursday,
the **Friday Digest** email lands at 6pm GMT (Feature 3): *"Power
Rankings, Week 1."* Tom reads it on the tube, taps the deep link
back into the app, places a trade. The group chat is *outside* the
app (WhatsApp), but the **league chat** (Feature 4) gets its first
posts on Friday night when Marcus posts the *"down bad"* gif after
his copper short blows up.

### Day 14 — the mid-season shock

Tuesday 8am, every member sees a countdown banner: *"Shock incoming:
Wednesday 6pm GMT"* (Feature 2). The WhatsApp group lights up:
*"oh god what's going to happen"*. Wednesday 5:55pm, four of them
are on the bus, on the toilet, in the library — all watching their
phones. 6pm hits. **OPEC surprise cut**. Oil up 14%. Marcus (oil
captain) doubles his equity overnight, leapfrogs Eleni into the
lead. Live chat goes wild. The **Mini-Cup bracket** seeds (Feature
11): top 4 enter (Marcus, Eleni, Kayla, Tom — all of them, because
it's a 4-player league). Head-to-head sub-brackets start, running
alongside the main league. The **algorithmic rivalry detector**
(Feature 15) flags Marcus-Eleni as the Rivalry of the Week. Their
faces appear side by side on the league header.

### Day 28 — the cinematic

Final 48 hours. Marcus and Eleni are within 1.2% of each other. Kayla
is 3rd, four points back. Tom is 4th but has won the Mini-Cup
(beat Eleni in the semi, Marcus in the final — a parallel triumph).
Friday evening: the **Live Window** opens (Feature 16) for the final
hour. All four are in-app, watching each other's trades render on
the **shared chart**. Marcus pulls ahead by 0.8% with 15 minutes
left. Eleni goes all-in on a desperate gold long. Gold goes nowhere.
The clock hits zero. The **end-of-league cinematic** (Feature 25)
auto-plays for all four: podium reveal (Marcus 1st, Eleni 2nd, Kayla
3rd), the season's hero trades montage, the editorial line *"The
Maths Department closed with Marcus's OPEC-Wednesday win standing
as the season-defining trade"*. The cinematic frames screenshot
straight into WhatsApp.

### Week after — the legacy

The **Hall of Fame page** (Feature 8) is live at
`comodex.app/online/legacy/<id>`. Eleni shares the URL on her
LinkedIn (it's her first competitive finish — 2nd of 4 in a maths-
society league reads well to a graduate-scheme reviewer). Marcus's
profile gets a **Champion** badge (Feature 17) for the league, plus
a **Captain Hero** badge for his OPEC-Wednesday call. Tom gets a
**Mini-Cup Winner** silver badge. The **Top Societies leaderboard**
(Feature 23) updates: Exeter rises one position on the national
table because all four of them just played a 30-day league. Eleni
opens the app the next Monday morning: the **Themes carousel** is
showing *Stagflation Returns* this week, and the **Daily Featured
Contest** (Feature 22) is showing today's market — copper, oil,
silver. She taps in, places her one trade, finishes 1,247th of 4,891.
Three minutes total. She'll be back tomorrow.

That's the rhythm. The leagues are the marathon. The cinematic is
the finish line. The badges are the medal cabinet. The daily
contest is the morning coffee. The four pieces *together* are the
product — and the WhatsApp group lights up at every transition.

---

## Section 5 — What to Cut

A feature list is a wish list. A design bible is a *prioritisation*.
These are the things currently in or planned for Online that should
be killed or pushed back so the things above can actually ship.

**Cut: the six-format configurator on the surface.** Standard, All-In,
Last Man Standing, Pairs, Inverse, Speedrun — six format cards on
the create flow. Three of them (All-In, Inverse, Pairs) will be
chosen by ~3% of leagues each. They're cool, but they're
*configurator clutter* on the most important first-create surface.
Keep Standard, Speedrun, and Last Man Standing. Move the other three
to an "Advanced format" expander, hidden by default. The themed
leagues (Feature 1) provide variety more cheaply than format
proliferation.

**Cut: the 90-day "Season" duration.** Six durations is too many.
1/3/7/14/30 covers all the actual use cases. 90 days is the
*hypothetical* season-long format that doesn't pair well with a
student calendar (terms are ~10 weeks, not 13), and the Exeter Cup
(Feature 6) covers the term-long arc better. Drop 90-day. Keep
five durations, default 14.

**Cut: the fake Bloomberg / IG / ICE sponsor cards.** They are
*selling a relationship the product doesn't have*. Until we have an
actual sponsor signing an actual deal, every fake sponsor is a
credibility tax on the rest of the product. Replace with the
society-committee curator (Feature 21) and *one* genuinely-aspirational
empty slot that says *"Sponsor a contest — get in touch"* with a
link to a contact form. Honesty beats theatre.

**Cut: the duplicated header navigation in `LeagueLanding` vs `
OnlineCompetitiveMode`.** Two nav bars, two back arrows, two
COmodex marks. Pick one wrapper, stick to it, simplify the
component tree. Currently a maintenance trap and a visual one.

**Cut: the "Friends-only" privacy tier on v1.** The spec mentions
it as a third option; it requires a friends-list table that doesn't
exist. Build the friend-of-friend visibility (Feature 5) first —
that's the privacy tier that *matters* — and add explicit
friends-only later when there's a friends graph to gate on.

**Cut: the Power Rankings *with editorial* until templates are
craft-quality.** The mechanic (Feature 7) ships, but the editorial
copy must clear a quality bar (read by a designer/writer, not just
an engineer). Otherwise it's "Strava's weekly summary, but written
by a bot" — and a bad version of this damages trust in the *real*
version. Better to ship rankings *without* editorial copy in v1 and
add it in v2 with hand-tuned templates.

**Cut: real-time chart co-presence (Feature 16) for v1.** The Live
Window is the most-magical feature on the list but also the most
likely to fail technically (latency, mobile WebSockets, server
costs). Ship the chat (Feature 4), the captain reveal (Feature 10),
and the cinematic (Feature 25) first. The Live Window comes after
basic realtime is proven stable, not on the same release.

**Cut: starting cash above $100k.** The configurator currently
offers $10k / $50k / $100k / $1M. The $1M option is theatre — at
$1M starting cash, percentage P&L is the same shape, but the
numbers lose grounding ("did I just lose $48,000?" — yes, but it
feels meaningless). Keep $10k / $50k / $100k. Drop the $1M.

Subtraction is design.

---

## Section 6 — Implementation Order

The 25 features cannot ship at once. They will ship in milestones. The
ordering optimises for three things: *engagement multipliers ship
first* (themes, deep links, chat — the cheap things that lift every
session), *real-time infra ships before features that depend on it*,
and *the cinematic capstone ships before the social graph features*
so each league closure feels like an event from day one.

### Phase 6 — close out the merger (this branch, 1–2 days)

The existing Phase 6 in the spec is *"migrate the 9 Competition
scenarios into sponsored_templates seed data + delete deprecated
files"*. That stands. Plus three additive wins:

- **Feature 1 (Themes carousel)** — repurpose `engine/leagueThemes.js`,
  put the 8 themes on top of the configurator. ~1 day. Massive
  reduction in create-flow friction.
- **Feature 21 (Rename Sponsored → Featured + society curator)** —
  rename one file, re-seed mock data with the society committee.
  ~half a day. Removes the credibility tax of fake sponsors.
- **Feature 24 (Deep-link invites)** — add `/join/:code` route,
  share-sheet integration on the create-success screen. ~1 day.
  Single highest-ROI growth feature.

These three plus the migration cleanup land before merge to main.

### Phase 7 — the engagement spine (next sprint, ~2 weeks)

- **Feature 4 (League chat)** — Supabase realtime channels, chat
  panel in the league view. Largest dependency for everything else.
- **Feature 10 (Captain Pick)** — additive scoring layer + Sunday-
  night push notifications.
- **Feature 7 (Power Rankings)** — without editorial copy in v1
  (per cut list), just the data view.
- **Feature 8 (Hall of Fame)** — permanent legacy page at season end.
- **Feature 25 (End-of-league cinematic)** — needs a motion-design
  pass; budget a week for craft.

After Phase 7, every league has: real-time chat, a weekly captain
ritual, a Monday rankings view, a permanent archive, and a celebratory
ending. The product feels *alive*.

### Phase 8 — the friend-group amplifiers (~2 weeks)

- **Feature 3 (Friday Digest email)** — Supabase edge functions, email
  provider.
- **Feature 2 (Mid-season shocks)** — wire `engine/leagueShocks.js`,
  add push notifications.
- **Feature 12 (Commissioner / Deputy roles)** — additive permissions.
- **Feature 17 (Profile badges)** — engine + UI, starter set of ~15
  badges.
- **Feature 5 (Friend-of-friend visibility)** — RLS policy, hovercard.

### Phase 9 — the society arena (~3 weeks)

- **Feature 19 (Handicap system)** — needs ≥30 days of league history
  to be meaningful, so timed for Phase 9.
- **Feature 22 (Daily Featured Contest)** — daily seeded market,
  shareable card.
- **Feature 23 (Top Societies leaderboard)** — `societies` table,
  inter-uni aggregation.
- **Feature 15 (Rivalry auto-detection)** — algorithmic storyline
  feature, depends on Power Rankings infra from Phase 7.

### Phase 10 — the season capstones (~4 weeks)

- **Feature 6 (Exeter Cup)** — full annual tournament infrastructure;
  the cup season runs Feb–May so Phase 10 must complete by January.
- **Feature 9 (Transfer Window)** — mid-season rebalancing.
- **Feature 11 (Mid-Season Mini-Cup)** — reuses the Cup bracket UI
  from Phase 10.

### Phase 11+ — the deep features (open-ended)

- **Feature 13 (Pre-Season Draft)** — high UX complexity, ship when
  the realtime infra is battle-tested.
- **Feature 14 (Peer-to-peer Mid-Season Trade)** — needs careful
  pricing fairness.
- **Feature 18 (Shared Portfolio pairs)** — second-order content
  generation feature.
- **Feature 20 (Blind League)** — opt-in format, ships when there's
  capacity.
- **Feature 16 (Real-Time Co-Trading Live Window)** — the most
  technically ambitious feature, parked until realtime is rock-solid.

The principle throughout: *ship the engagement multiplier before the
content depending on it*. Chat before Captain Reveal animation. Hall
of Fame before Cup Final ceremony. Daily Contest before Top Societies.
Each phase compounds on the last; the product gets *more social* every
month rather than *more featureful* every month.

---

*End of design bible. The next pass belongs to the engineer who has
to build this. Push back hard.*
