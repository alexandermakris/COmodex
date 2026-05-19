# COmodex — META Deep Design

The design bible for the **cross-cutting systems** of COmodex. Everything
that does not belong to a single mode — onboarding, profile, retention,
social, design system, achievements, society, sound, sharing, mobile/PWA —
is specified here. Sister documents handle Career, Tycoon, Leagues, and
Competitions individually.

*Status:* v1 draft. *Branch:* `arch/design-meta-20260519`. *Author:*
lead-designer pass, 2026-05-19.

> A trading sim with four modes lives or dies on the connective tissue
> *between* the modes. The simulation is good. The connective tissue is
> not — yet. This document is the plan to fix it.

---

## Section 1 — Forensic current state

What actually exists in code today, in the order a player meets it.
Honest, file-cited, no varnish.

### 1.1 The main menu

`src/components/MainMenu.jsx` (229 lines) is the orientation surface. It
renders three responsibilities stacked vertically: the brand wordmark
("COmodex" in Playfair Display + "Commodity trading" in 11px gold tracked
caps), a player chip below it, three "door" cards (Run a firm, Career
mode, Online competitive), and an auth footer with email + sign out. The
implementation consumes `src/styles/tokens.js` (gold, surface, text,
type, cls, motion), so the menu is one of only ~12 files in the codebase
that has actually adopted the new design system.

The three doors are good. They use a `DoorCard` component with a hover
lift, gold-edge accent on the third door (Online competitive is the
"hero" one), and Framer Motion fade-up stagger. Each card has a title in
serif, a single-sentence blurb in body, and a `cta` line in gold. This
is the *one screen in the product that fully embodies the modern luxury
fintech tone the refresh aims for.* Every other surface trails it.

The player chip is a 48px `CharacterAvatar` (or a serif initials disc if
appearance is missing), the player name in Playfair, a metadata line
that reads `{traderType} · OVR {overallRating} · {badgeCount}/8 badges`,
a `TraderTierBadge`, and a tiny "Edit" affordance. Clicking it routes to
`profile-setup`. The OVR number and traderType come from the legacy
QuickLife character builder (see 1.3); the badge counter comes from
`competitionMeta.js`. Two systems, one chip — an artefact of the
pre-merger architecture surviving.

Auth footer is minimal: email + sign out. No settings, no help, no
"about". For a v1 of the menu this is correct; later it has to absorb a
settings sheet, a notifications inbox, and a "what's new" beacon.

**What's missing from this screen, today:** a streak counter, a daily
mission tile, a notifications dot, a "what's happening in your leagues"
banner, a "your firm earned $X while you were away" Tycoon delta, and
any sense of *temporal context* (is the market open? is there a
catalyst today? is one of your leagues mid-shock?). The menu is a
static disambiguator, not a daily *hub*. That is the single largest
meta-system gap in the product.

### 1.2 Auth flow

`src/components/auth/AuthScreen.jsx` (270 lines) is the unauthenticated
wall. Magic link (primary) and password (secondary, with sign-up toggle)
are offered on tabs. The styling is the *original* dark gold-on-deep
ink palette — Playfair "COmodex", JetBrains Mono labels, gold buttons,
"Commodity Trading Terminal" in caps — and predates the formal
tokens.js refresh. Inputs are hand-rolled with hex classes. The footer
says "Single-player. No public leaderboard. Saves stay on this device."
which is *no longer true* now that Online Competitive Mode ships — a
small but telling copy-debt instance.

`src/state/authContext.jsx` (94 lines) wraps `supabase.auth` in a
`AuthProvider`. It exposes `{ session, user, loading, signInWithMagicLink,
signInWithPassword, signUpWithPassword, signOut }`. The loading state
prevents the auth screen from flashing for returning users — a polish
detail that's correct. There is *no* `onAuthStateChange` side-effect
that creates a profile row in `profiles` (Supabase), kicks off a welcome
email, or attempts to link the user to a society league. Auth currently
*creates a Supabase session and stops*.

No social sign-in (Google, Apple). No university email validation. No
SSO with an Exeter CTS Discord. No invite-code-only signup gating. The
door is genuinely open. For a product whose vision is "your friend group
plays this," that's a missed funnel.

### 1.3 Profile setup

`src/components/PlayerProfileSetup.jsx` is 34 lines — a thin wrapper
around the *very* fat `quicklife/CharacterCreation.jsx` (1073 lines).
The wrapper renders a "Welcome to COmodex" banner above the rich
character builder and saves the resulting character to
`localStorage` via `src/state/playerProfile.js`.

The CharacterCreation builder, written for an earlier "QuickLife" mode
that was later cannibalised, asks the player for: name, pronouns, an
appearance configuration (face, hair, skin, eyes, expression), a clothing
style, a backstory (origin city, family background, dream), and trader
attributes that resolve to a `traderType` (aggressive / disciplined /
contrarian / macro / etc.) and an `overallRating` number on a 1–100
scale. The output is a `profile` object that *every mode reads*. It
genuinely is a single identity across the product. That much works.

But: the builder is 1,073 lines, has its own visual idiom (large emoji-
style avatars, neon attribute sliders, a faux-3D mannequin), and takes
~3 minutes of setup *before the player has done anything*. The Vision
doc is explicit: minute one of session one should be a *trade*, not a
character creator. Profile setup violates the Vision the moment a new
account is created. It's also the largest single file in the cross-
cutting surface and the visual style is the furthest from tokens.js of
any flow in the app.

`playerProfile.js` (60 lines) stores the profile in localStorage under
key `commodex_player_profile`, versioned. There is no Supabase row, no
sync, no "your profile is yours across devices." A player who clears
storage or installs the PWA on a second device loses their identity.
Auth and profile are entirely *decoupled* in the data layer — auth is
remote (Supabase), profile is local. That's a fault line.

### 1.4 Onboarding — or the lack thereof

This is the single sharpest gap in the meta layer. Let me lay it out
plainly.

There exist *three* "onboarding-shaped" components in the codebase:

1. `src/components/Onboarding.jsx` (268 lines) — a name input,
   difficulty picker (Learning / Career / Challenge), and a cinematic
   "Goldman Commodity Desk · London · Summer Analyst · Day One" overlay
   with a "The desk is waiting" caption. **Reached from RunSetup, not
   from auth.** I.e. only on the *customised* career start path; the
   default `startNew` path skips it entirely.

2. `src/components/FirstTradeWalkthrough.jsx` (104 lines) — a 4-step
   modal that teaches commodity, sizing, stops, journaling. Fires once
   per career in the DailyLoop. Useful, but *inside* the trading desk —
   the player has to already be in Career mode to see it.

3. `src/components/TutorialGate.jsx` (75 lines) and
   `src/components/GuidedTutorial.jsx` (171 lines) — contextual
   tutorial overlays that fire on first promotion, first compliance
   flag, first world map open, etc. Career-mode-only. None of these
   appear in Tycoon, Leagues, or Competitions.

What does *not* exist:

- A **first-time-user flow** that runs after sign-up and before the
  first time the player sees the main menu. The current sequence is:
  `AuthScreen → PlayerProfileSetup (3-min character builder) → MainMenu
  (three doors)`. Nothing in between teaches *what the product is*,
  *which door to pick*, or *what success looks like in week one*.

- A **90-second first-trade flow**. The Vision doc opens with this
  scene — sign in, see "today's market opens in 12 seconds", get
  dropped into a single chart, one brief, one trade button, and emerge
  90 seconds later with $2,400 of make-believe P&L and a named MD
  saying "See you tomorrow." None of that is built. The player who
  signs in today is staring at a character builder.

- A **7-day onboarding arc**. There is no concept of "you are on day 3
  of onboarding, here is what unlocks tomorrow." Career mode quietly
  starts in `intern` rank and the player figures out the rest. There
  are no welcome emails, no day-2 nudge, no day-7 graduation.

- A **mode-tour**. There are three modes (four in the spec). No
  onboarding flow explains which is which. The blurbs on the door
  cards are one sentence each. A new player cannot tell why Career and
  Online Competitive are different things until they've opened both.

The cost of this gap is large and will be quantified in Section 2. For
now: **the onboarding system is essentially absent.** What ships today
is a character builder followed by a menu, and the modes onboard
themselves with their own tutorials of varying quality. There is no
*meta* onboarding.

### 1.5 The design system — tokens.js

`src/styles/tokens.js` (213 lines) is the *correct* design system for
the product. Defined: a gold palette (base, warm, bright, glow, faint,
edge), a surface palette (deep, raised, raisedHi, warm, border,
borderHi), a text ramp (hi, body, muted, faint, ghost), status colors
(profit/loss/warn/info), a typographic scale with Playfair serif and
JetBrains Mono, spacing/radius scales, motion presets (fadeUp, fadeIn,
springIn, hoverLift, pressPill, stagger), and a Tailwind class recipe
bundle (`cls.page`, `cls.card`, `cls.cardHover`, `cls.ctaPrimary`,
`cls.ctaSecondary`, `cls.input`, `cls.segmentGroup`, etc.).

**It is well-designed.** The motion presets in particular — six named
animations, all using `[0.22, 1, 0.36, 1]` for "luxury easing" — would
unify the product if used.

**It is adopted in ~12 files**, all in `src/modes/competitions/` and
`src/modes/online/` plus `MainMenu.jsx` and `CareerHub.jsx`. That is
the *online competitive surface*, by design — the refresh was scoped to
the new mode. Career's ~80 sub-components, Tycoon's ~25, all of the
shared components, and Quick Life's avatar builder all use the
*pre-refresh* token vocabulary: `text-gold`, `bg-bg-secondary`,
`border-border`, `text-h`, `text-data`, `text-micro`, and a bag of hex
literals.

The result is a **visual bifurcation**: the moment you enter Online
Competitive Mode, the product looks like a 2026 fintech app. The
moment you re-enter Career Mode (the deepest, most-played mode), it
looks like 2023. Same brand, two visual generations. The player feels
this within ten seconds of crossing the boundary.

### 1.6 Sound system

`src/utils/useSound.js` (89 lines, formerly `sound.js` per the brief —
the file was renamed to `useSound.js` as a React hook). Six
procedurally synthesised sounds: `playTick` (price update),
`playAlert` (two-tone event), `playProfit` (ascending 4-note ding),
`playLoss` (low sawtooth thud), `playCareerDefining` (triumphant
fanfare), `playEvent` (descending 3-note motif). All are generated via
Web Audio oscillators at runtime — no audio files, no network cost.
The implementations are *good* — short, tasteful, character-appropriate.

`grep -rln "useSound" src` returns three files: the hook itself,
`TradeCloseFlash.jsx` (plays profit/loss on trade close), and
`DailyLoop.jsx` (plays event when a daily event fires). **That is the
entire sound surface of the product.** Six sounds, two consumers.

The product has dozens of moments that *want* sound: rank promotion
ceremony, league standings flip, weekly report unfurl, retirement
screen, achievement unlock, sponsor competition completion, MD
conversation arrival, news ticker breaking-news, Tycoon trader hire,
firm IPO. Every one of them currently happens in silence. The sound
infrastructure exists; the wiring does not.

### 1.7 Achievement system

`src/engine/achievements.js` (540 lines, **55 achievements** by my
count, not 50+ as casually estimated). Categories: trading (9),
returns (6), career (10), risk/discipline (6), tycoon (6), relationships/
society (7), exploration (4), meta (~7). Each achievement has an `id`,
`category`, `title`, `desc`, `icon` (emoji), and a `check(state)`
predicate. The engine exports `checkAchievements(state)` and
`evaluateAchievements(state)`.

Achievements are evaluated in App.jsx's effect chain on every state
change, with newly-unlocked IDs persisted to `state.achievements`. There
is a `state.achievements` array in Career and an analogous lifetime
counter in Tycoon. **There is no cross-mode achievement registry.**
The 7 "relationships" achievements (League Founder, Cup Defender,
Comp Streak, Recruiter, Mission Streak 7/30) all reference fields that
*could* live cross-mode (`s.leaguesCreated`, `s.competitionStreak`,
`s.referralsSuccessful`, `s.bestMissionStreak`) but in practice these
checks only run inside Career state, so a player who only plays Tycoon
will never unlock any "social" achievement.

Surface: `AchievementPanel.jsx` (85 lines, Career drawer) and
`AchievementsPanel.jsx` (139 lines, an older variant — the duplicate
`ach({...label: title})` shim in achievements.js exists to make both
panels work). Both render the same data with slightly different UIs.
Neither appears in Tycoon, Leagues, Competitions, or the main menu.
A new player cannot see what achievements exist, what they've earned,
or what they're chasing — unless they're inside a Career save and find
the drawer.

**Achievements exist but are functionally invisible** to ~70% of the
product surface. They're also missing a *celebration*: an
`achievement_unlocked` toast fires inside DailyLoop, but there's no
end-of-session highlight reel, no badge case on the profile, no shareable
artefact. Steam-quality achievement plumbing, post-it-note presentation.

### 1.8 Trader Tier — the cross-mode prestige

`src/engine/traderTier.js` (141 lines) is the *one* cross-cutting
prestige system that already works. Five tiers (Cadet, Trader, Senior,
Partner, Legend) on a points ladder: 0 / 50 / 200 / 500 / 1500.
Points come from four mode-specific sources:

- Career: rank reached × table (Intern=0, Graduate=5, Analyst=15,
  Junior=30, Trader=55, Senior=90, VP=130, Partner=175) per save
  slot, plus 100 on retirement, plus 25 for a "pyrrhic" survival.
- Tycoon: 1 point per $5m of peak AUM.
- Leagues: 50 per league win, 20 per top-3 finish.
- Competitions: 30 per win, 10 per top-10% finish.

`getTraderTier()` returns `{ points, current, next, pct, pointsToNext,
breakdown }`. `TraderTierBadge` (60 lines) renders a small pill on the
main menu chip.

**This is the model for every other meta system.** It does the right
thing: reads from localStorage of each mode independently (so no
circular imports), aggregates lifetime stats, exposes a clean tier
object, renders compactly. Three problems:

1. **It's barely visible.** A small pill on the main menu profile chip
   and… that's it. No tier-up ceremony. No "you reached Senior"
   notification. No tier history. No tier badge on shared cards.
   No tier on the auth footer. No tier in CommodTimes when someone hits
   Legend. The most ambitious cross-cutting prestige in the product is
   the *quietest* surface in the product.

2. **The points calibration is untested.** 1500 points for Legend
   requires ~17 Partner-rank retirements *or* a $7.5b AUM Tycoon firm
   *or* 30 league wins. The first is unreachable for casual players,
   the second is implausible, the third requires a 5-year time horizon.
   Without data we can't be sure but anecdotally: Tier 4 (Partner) is
   probably the ceiling for 90% of players who ever reach it.

3. **No persistence to Supabase.** It's all localStorage. Cross-device
   continuity broken. League rivals can't see each other's tiers
   without a backend round-trip.

### 1.9 Legacy Trader system

`src/engine/legacyTraders.js` (241 lines). On retirement or bankruptcy,
the career snapshots `{ id, name, reason, finalEquity, finalReturn,
daysPlayed, closedTradeCount, winRate, signatureCommodity,
legacyScore, finalRank, firmId, savedAt }` into a localStorage roster
capped at 50. Future careers (the same player's, in any save slot)
surface those legacy traders three ways: a CommodTimes article ("X
returns to the conversation"), a colleague-style trade idea voiced by
the legacy trader, and a headhunter offer ("Firm Y is rebuilding their
crude desk after Z's exit"). Hooks are templated, signature commodity
biases the trade direction, all deterministic per dayIndex.

This is **excellent meta-progression**, on the level of Hades' Shade
system or Dwarf Fortress's legends mode. The Vision doc calls it out as
a Year-2-feature: "your retired Careers archived as exportable PDFs —
her trading memoir" / "Hall of Fame entry." The MVP exists.

What's missing: a cross-player legacy pool (currently localStorage, so
your roommate's retired trader will never appear in your news), an
in-app Hall of Fame surface (the legacy roster has no UI), and
persistence to Supabase. The feature lands at maybe 40% of its potential.

### 1.10 Society Page

`src/engine/societyPage.js` (209 lines). Detects six "moments" in
Career state diff — comeback, hot_streak, blowup, contrarian_win,
rookie_standout, retiring_legend — and produces a Bloomberg-Markets-
style auto-generated profile article. Templates have a `headline()`
function and a `body()` array of paragraph builders. Each fires at
most once per career (logged in `state.societyPageLog`). Articles
land in `state.commodTimesLog` and appear in the in-game newspaper.

The writing is *very good* — clipped, novelistic, FT-tone. "Compliance
has flagged nothing unusual. Colleagues are split on whether to fade
{name} or join the bandwagon." That voice is the single biggest
narrative asset in the product. It exists; almost nobody sees it.

Why almost nobody sees it: (a) Career-only — no Society Page fires
inside Leagues or Tycoon. (b) Buried inside the CommodTimes newspaper
overlay, which is itself a secondary surface. (c) No notification when
one drops. (d) No share artefact. (e) Only six templates — a player
who plays for a long career will see each at most once.

### 1.11 Sharing infrastructure

Two artefacts:

`src/components/ShareableMoment.jsx` (186 lines): a modal that fires
after a trade closes if the trade is "exceptional" (pnl ≥ £300 or
|return%| ≥ 15). Renders a gold-bordered card with commodity name,
direction, entry → exit prices, return, P&L, and the player's thesis
in italics. Includes a `navigator.share()` call (works on mobile) and
an alert fallback ("Screenshot this card to share"). The card design
is decent but uses inline hex literals — not tokens.js. The "Save image"
button doesn't actually save an image; it calls Web Share, which on
desktop just falls through to the alert.

`src/components/CareerCardExport.jsx` (219 lines): an end-of-career
summary card — rank, city, win-rate, best trade, recent timeline. A
manual "screenshot it!" prompt rather than a real export. Designed for
the post-retirement screen.

**Cumulative effect:** the player has two "share" surfaces, neither
of which produces an actual file. Both rely on a manual screenshot or
the mobile share sheet. On desktop, the product effectively *cannot*
be shared. This is a critical retention hole — the Vision's
"recruitment story" *is* the shareable card.

### 1.12 CommodTimes newspaper

`src/components/CommodTimes.jsx` (198 lines). A broadsheet-styled
overlay with masthead ("The CommodTimes · Global Commodity Intelligence
· Est. 1873"), section nav (Markets, Macro, Energy, Metals, Shipping,
Agri, Careers, Opinion), tag filter, search, reading-list bookmarks,
unread filter, lead-story-plus-side-column layout, full-article overlay
with bookmark toggle. The Georgia/Playfair serif typography is *the
strongest piece of brand-typography work in the product.* Genuinely
feels like a paper.

It is **Career-only**. State is read from `useStore()` which is the
Career store. Tycoon has no newspaper. Online Competitive has no
newspaper. Leagues used to share Career's but now (post-merger) are
their own state. The single most "novelistic" surface in the product is
locked inside the deepest mode, where only the most-engaged players
ever see it.

### 1.13 PWA layer

`public/manifest.json` is a competent minimal PWA manifest: name,
short_name, dark background `#0D1117`, gold theme `#C8A84B`, portrait
orientation, categories (education, finance, games), two SVG icons (192
and 512, both maskable), one shortcut ("Today's Desk" pointing to `/`).
`index.html` (49 lines) wires the manifest, declares the iOS PWA
meta tags (`apple-mobile-web-app-capable`, `status-bar-style:
black-translucent`, `apple-mobile-web-app-title: COmodex`,
`apple-touch-icon`), and registers `/sw.js` (the service worker)
silently on load.

`public/sw.js` (not read here but exists) handles offline caching.
`PWAUpdateBanner.jsx` (36 lines) listens for a `swUpdate` custom
DOM event and shows a top banner with "Update now" / "Later".
`PWAInstallPrompt.jsx` (29 lines) shows after 3 days of play with
platform-specific instructions ("Tap Share → Add to Home Screen").

**What's missing:** App Store presence (no Capacitor wrap), real
push notifications (no Web Push registration, no Notification API
use), background sync, share targets, file handlers, no Apple/Google
icons that meet store guidelines, no marketing screenshots, no
"What's new" surface. The PWA is technically correct for browser
install. The product cannot today be discovered or installed via the
App Store, which is the *only* surface that university students
actually browse for apps. Mobile-shaped, store-invisible.

### 1.14 Notification surface

**There is none.** No web push, no in-app inbox, no email beyond the
Supabase magic link, no badge counter on the menu, no
`Notification.requestPermission()` call anywhere in the codebase. A
player who closes the tab is never re-engaged. A league shock that
fires while a player is offline produces zero outbound signal.

The closest analogue is `WhileYouWereAway.jsx` (a Tycoon screen that
shows the player what their firm did while they were away). That's
*incoming* reconciliation, not outbound notification. The latter does
not exist.

### 1.15 Retention loop

The honest answer: there isn't one. The product has zero scheduled
outbound touchpoints. A player who plays today and forgets the URL
tomorrow has no reason to remember it on day three. The streak
counter exists in the DailyMission code (`state.bestMissionStreak`)
but the daily mission itself fires from inside Career mode, with no
push, no email, no widget.

Compare to the systems that *do* drive retention in other products:
Strava's weekly summary email, Duolingo's "your streak is in danger"
push, Spotify's Wrapped, Wordle's "your guess at noon" pattern,
Notion's "you have unread mentions" inbox. **COmodex has zero of
these surfaces.** It is a product that retains via *quality* alone —
the player has to want to come back. For a society-driven product
where 200 friends need to all log in at vaguely the same cadence to
make the league feel alive, this is the biggest single risk to product
durability.

### 1.16 Cross-mode persistence

What persists across modes today (all localStorage, all device-local):

- `commodex_player_profile` — name, appearance, traderType, OVR.
- `commodex_career_slot_0..9` — Career save slots (10 cap).
- `commodex_firm_v1` — the single Tycoon firm.
- `commodex_leagues` — leagues the player is in.
- `commodex_competition_meta_v1` — lifetime competition stats.
- `commodex_legacy_traders` — retired/bankrupted trader roster.

What is *not* persisted to Supabase: everything in the above list. The
only Supabase data today is the `auth.users` row. There's a
`supabase/migrations/` folder with the start of league tables (per the
spec), but the application code path for non-league state is entirely
local. This means: install on a second device = lose everything. Clear
browser storage = lose everything. League members cannot view each
other's profile, trader tier, or career history.

### 1.17 Visual debt

Two parallel design systems. Three accent gold values floating around
(`#C8A84B`, `#E8C56B`, `#F6E27A` — the third in ShareableMoment).
At least four different ways to draw a card (the modern `cls.card`,
the legacy `card` Tailwind class, hand-rolled inline styles with hex
literals, and Quick Life's chunky 3D-ish panels). Three different
button systems (`cls.ctaPrimary`/`Secondary`/`Quiet`, the legacy
`btn`/`btn-primary`, and inline buttons). Two avatar systems (the rich
`CharacterAvatar` and a fallback "first two initials in a serif disc").
Two newspaper looks (CommodTimes' rich broadsheet, and the simpler
ticker UIs).

**The visual surface is uneven.** Online Competitive looks new, Career
looks old, Tycoon looks intermediate. Quick Life's character builder
(which gates every new player) looks like a different product.

### 1.18 Bugs in shared surfaces

A non-exhaustive scan:

- The achievement system has *two* React panels backed by the same
  data, with a `label: title` shim in the engine to keep both alive.
  One panel is dead but never removed (`DEAD_CODE.md` should list it).
- `ShareableMoment` claims "Save image" but doesn't save an image;
  it falls through to `navigator.share` or an alert.
- The AuthScreen footer says "Single-player. No public leaderboard.
  Saves stay on this device." which is no longer true.
- The PWA install prompt fires on day 3 of *Career* play, not day 3
  of *being a user*. A player who only plays Online Competitive will
  never see it.
- The TraderTier badge on the main menu chip can render with `pct: 1,
  pointsToNext: 0` when the player is at Legend — fine logically, but
  the progress ring renders as a full gold ring which a new player
  could mistake for "almost there" rather than "topped out."
- The Society Page's `cohort consensus` field referenced in
  `contrarian_win` is never actually populated (no `t.contrarian` field
  on closed trades), so that template effectively never fires.
- `PlayerProfileSetup` saves to localStorage with no error handling
  beyond a console.warn; if storage is full, the user silently can't
  proceed.
- `MainMenu` reads `loadLifetimeMeta()` *synchronously on render*,
  which is fine today but won't be once it's a Supabase round-trip.

None of these are catastrophic. Cumulatively they're the kind of
papercuts that make a product feel "fine" instead of "great."

---

## Section 2 — Working / wrong

The diagnosis. What the meta layer gets right, what it gets wrong, and
where the cost lands. Honest.

### 2.1 Five strengths

**1. The visual identity is real and defensible.** Gold-on-deep-ink,
Playfair serif for display, JetBrains Mono for labels, Inter for body.
This is *not* a generic palette. It reads as FT-weekend-supplement
meets fintech terminal, and the moment a player sees the main menu
they understand what kind of product this is going to be. The
typographic restraint — no neon, no bouncing emoji, no rounded
Material UI cards — is what makes the product feel premium at a phase
where it has zero polish budget.

**2. The Trader Tier abstraction is right.** A single lifetime
prestige that aggregates Career retirements, Tycoon AUM, League wins,
and Competition placements is the *correct* solution to a four-mode
product where each mode wants its own ladder. The breakdown object
(`{ career, tycoon, leagues, competitions }`) makes the player feel
the weight of their cross-mode play. It does the structural work of
"this is one product, not four." It deserves the prominence it does
not yet have.

**3. The CommodTimes newspaper.** Genuinely beautiful. The masthead,
section navigation, lead-story-plus-side-column layout, Georgia serif
body type, reading-list bookmarking — this is the strongest piece of
craft in the codebase. It's also the largest "tone-defining" surface
the player can encounter. When players talk about "what makes this
feel different," they will point at the paper.

**4. The Society Page voice.** The six templates in `societyPage.js`
read like *actual* trade-press profile pieces. "Compliance has flagged
nothing unusual. Colleagues are split on whether to fade {name} or
join the bandwagon." This is the *one* meta-system that operationalises
the Vision doc's "narrative tone" promise. It works.

**5. The legacy trader system is rare and excellent.** The mechanic of
"your retired trader becomes future-player content" is on the level of
Dwarf Fortress's legends mode. It produces real emergent narrative
density at low ongoing cost. The MVP exists and is correctly scoped to
localStorage-first with an obvious upgrade path to a backend pool.

### 2.2 Ten problems

**P1 — Onboarding does not exist.** The player meets a 3-minute
character builder before they have any reason to care about a
character. The Vision's 90-second first-trade is unbuilt. This is the
single highest-leverage gap in the product.

**P2 — Design system applied to ~12 of ~200 components.** Visual
bifurcation between Online Competitive (new) and Career/Tycoon/Quick
Life (old) creates the impression of three products under one brand.

**P3 — Sound exists, is taste-correct, and is wired to 2 of ~200
components.** Six well-designed sounds, two consumers. Every
ceremonial moment in the product is silent.

**P4 — No notifications anywhere.** No web push, no email beyond
magic links, no in-app inbox. The product cannot reach a player who
isn't already in the tab.

**P5 — Sharing produces no files.** ShareableMoment and CareerCardExport
both ask the player to take a screenshot. On desktop, the product is
effectively un-shareable.

**P6 — Achievements are invisible.** 55 achievements, no badge case,
no public profile, no shareable artefact, no celebration toast that
isn't buried inside Career.

**P7 — Profile is local, auth is remote.** A player who installs the
PWA on a second device loses their identity. League members cannot
see each other's profile, tier, or career history.

**P8 — Society Page is Career-only.** The strongest narrative engine
in the product fires only in the deepest mode and only for the most
engaged players. The 80% of the player base that primarily plays
Tycoon or Online Competitive never sees it.

**P9 — No retention loop.** There is no daily ritual, no streak
counter on the menu, no scheduled email, no Sunday digest, no
"your friend Marcus just passed you" notification. The product retains
on quality alone.

**P10 — App Store invisible.** The product is a PWA with a competent
manifest. It is not in the App Store or Play Store. For university
students, the App Store is the only place they actually look for
apps. The product is effectively un-discoverable on the surface where
its target audience browses.

### 2.3 The visual bifurcation cost

The cost of P2 specifically deserves its own paragraph because it
compounds with every other problem. When a player crosses from Online
Competitive (modern) into Career (legacy), three things happen:

First, the player *feels* a generational shift. Spacing tightens. Card
radii change. The gold becomes slightly different (the legacy
`text-gold` Tailwind class resolves to a different hex than tokens.js
`gold.base`). Typography shifts (the legacy `text-h` is smaller and
denser than tokens' `numMd`). The interaction feel changes (legacy
buttons have no hover-lift; tokens' `ctaPrimary` does).

Second, the player *attributes* the shift incorrectly. They don't
think "this team is mid-refresh." They think "this section of the
product is older and less loved." Which it is, but for *implementation*
reasons, not for *value* reasons. Career is the deepest mode. Career
is where the player spends most of their time. Career *looking*
secondary is the inverse of the value mapping.

Third, the player *propagates* the impression. The screenshot they
take and send to a friend is overwhelmingly from Career mode (because
that's where they spend time), which is the *worst-looking* surface in
the product. The recruitment story handicaps itself.

The fix is mechanical: a full visual sweep applying tokens.js to every
component. The cost is real (200 files, weeks of work) but the
return-on-investment is direct — every screenshot the product
generates from that day forward is on-brand.

### 2.4 Unbanked premium feel — sound, haptics, animation

The product has the *infrastructure* for a premium feel — Framer
Motion is everywhere, the sound hook exists, the haptic affordance is
trivial via the Vibration API or Capacitor. The product does not
*use* this infrastructure.

Consider: when you sell a stock in Robinhood, the screen flashes
green, the device vibrates, a sound plays. When you complete a Strava
run, the screen fanfares with confetti, your route renders, the
achievement appears. When you finish a Duolingo lesson, owl mascot
celebration, sound, animation, share prompt. Every premium consumer
product *banks* the moment.

COmodex closes a profitable trade and silently increments a number.

The instruments are tuned. They are not played. Every ceremonial
moment in the product — trade close, rank promotion, league podium,
Tycoon firm milestone, achievement unlock, Society Page profile —
should be a *banked* moment: sound + haptic + animation + (where
sensible) confetti or fanfare. The cost is low (the systems exist).
The return on player perceived-premium-ness is enormous.

### 2.5 Missing onboarding — the funnel cost

A back-of-envelope on the onboarding cost. Assume the product
acquires 100 sign-ups in a recruitment week (Exeter CTS freshers'
fair scale). The current funnel:

1. 100 sign up (auth completes).
2. 100 land on the character builder.
3. ~70 finish the builder (estimate — it's 3 minutes long and asks
   for backstory, the friction is real).
4. ~70 land on the main menu and pick a door.
5. ~40 pick Career (the default), the rest split across Tycoon and
   Online Competitive.
6. Of the ~40 who land in Career: ~15 finish the in-mode tutorial
   (`FirstTradeWalkthrough`), the rest bounce within 90 seconds.
7. Of the ~15: ~8 come back day 2. The rest are gone forever.

That's *8 day-2 returners from 100 sign-ups*. An 8% activation rate.
For a product whose vision is "your friend group plays this," this is
catastrophic.

Now imagine the Vision's 90-second first-trade flow as designed:

1. 100 sign up.
2. 100 land *in* a trade (no character builder, no menu).
3. ~90 place the trade (the friction is one button).
4. ~80 see the "Solid first day. Most interns break even." beat and
   the MD's "See you tomorrow." line.
5. ~50 come back day 2.

That's 50 day-2 returners from 100 sign-ups. A 50% activation rate. A
6× improvement on a single screen change. **The onboarding gap is
worth more than any feature on the BACKLOG today.**

### 2.6 The retention vacuum

Retention is the dual cost: not just the absence of day-2 returns
from new players, but the slow churn of established players who have
no scheduled reason to come back.

In a Career save with no daily mission notification, no
"your-league-shock-fires-tomorrow" reminder, no Sunday digest, the
established player's return-frequency is gated by *guilt and curiosity
alone*. Both decay rapidly with absence. A player who hasn't opened
the app for 5 days is unlikely to open it on day 6 unless something
external (friend's WhatsApp message, calendar reminder) pulls them
back.

In a healthy retention loop, there are at least three scheduled
touchpoints per week per active player:

- **Daily:** the mission notification at noon ("Today's mission is
  live"), the morning brief email at 8:30 GMT, or the league chat
  message ("Marcus just took 1st"). One scheduled outbound *per day*.
- **Weekly:** Sunday digest, Power Rankings, weekly recap card. One
  scheduled summary *per week*.
- **Monthly/season:** end-of-season recap, Hall of Fame induction,
  Spotify-Wrapped-style annual review. One narrative arc *per
  long horizon*.

COmodex today has *zero* of these. The retention infrastructure has to
be built from scratch.

### 2.7 Society Page is undercooked

Six templates, each fires once per career. A player who plays a
50-hour career will see *at most* 6 Society Page articles, and
probably only 3 (because comeback and contrarian_win require specific
league/trade contexts that may never trigger).

The *idea* of Society Page is right: auto-generated profiles that
make the player feel narrativised. The *implementation* is
under-scaled: it should fire on dozens of distinct triggers (first
rank-up at a new firm, longest losing streak survived, first
$1m trade, first time matching a specific historical trade pattern,
weekly mention of "trader of the week" in any league), should have a
broader template pool (~30 templates rather than 6), should generate
shareable image artefacts, and should fire across modes.

The current implementation is a vertical slice of the right idea, not
the full feature.

### 2.8 Mobile / PWA / App Store strategy gap

The product is mobile-shaped (a portrait PWA with bottom nav, Career
desk on a small screen, the menu chip as the main identity anchor).
The product is *not* mobile-native. There is no Capacitor wrap, no
App Store listing, no Play Store listing, no native splash, no real
push notifications, no native share sheet integration beyond
`navigator.share`, no Apple Wallet card export, no native haptics.

The cost is not just discovery. It's also *trust*. A university
student does not bookmark a URL. They install an app from the App
Store. The product as a PWA looks, to a student browsing the App
Store for "trading game," to not exist. To a student who already
plays, the PWA is fine. To the 99% who do not yet play and never
hear about the URL from a friend, the product is invisible.

A Capacitor wrap is a 2-3 week project. The React codebase ports
without changes. The cost is modest. The discovery upside is large.
The trust upside is also large. This is the highest-leverage *tech*
investment the product can make this term.

---

*End of Section 2. Continued in Section 3.*
## Section 3 — Twenty huge features

Twenty cross-cutting features that, if shipped, would transform the
meta layer from "papercut-y connective tissue" into "the spine of a
product that demands daily return." Grouped in four batches of five:
onboarding & identity, retention loops, sharing & society, design
system & feel + tech & platform.

Per feature: pitch, problem, mechanics, UI/UX, benchmark, files
touched, why dramatic, risk, effort, dependencies.

---

### Batch 1 — Onboarding & identity (Features 1–5)

These five features answer "who am I, why am I here, what is this
product for me?" inside the first session and the first week. They
are the foundation; without them, every later feature is shouting
into a churned-out audience.

---

#### Feature 1 — The 90-second first trade

**Pitch.** Replace the post-auth character builder with a single
guided trade. The player signs in and is *immediately* on a chart
with a brief, a catalyst, a single CTA. Ninety seconds later they
have made $2,400 on a $50k book, an MD has spoken to them, and the
day has ended. No menu, no character, no city picker. The Vision doc
opens with this scene; the product does not ship it.

**Problem (80w).** Today: sign-up → 3-minute character builder → main
menu → three doors → pick Career → ~30 more seconds of orientation
before placing a trade. Best-case time-to-first-trade is roughly
five minutes; realistic-case is "they never get there." The product's
core verb (trading) is gated behind half-a-dozen identity decisions.
For a product whose pitch is "you'll trade in 90 seconds," this is
self-betrayal. Conversion to day-2 retention cannot exceed roughly
10% under this funnel. The feature most likely to be a *make-or-break
moment* for the player is one they never reach.

**Mechanics (180w).** After auth, the player lands not on the main
menu but on a fullscreen Trading Floor cinematic. The screen reads:
"Welcome. Today's market opens in 12 seconds." A countdown plays.
At zero, the screen renders a single chart for crude oil with three
distinct events scheduled today (OPEC meeting, inventory print,
weather window) and a brief above the chart: "Two events fire today.
The desk is small. Five minutes, one trade, end of day." A pulsing
gold "Take a seat" CTA. The player clicks. They see a stripped-down
trade panel: long/short toggle (defaulted to long with a tooltip
"This means you bet the price goes up"), a slider preset to 5% size
("$2,500 of your $50k book"), a thesis input ("OPEC tightens, crude
rallies — bullish"). One button: Place trade. The market moves over
the next 8 seconds (compressed time). Trade closes at +$2,400. The
result screen: "Solid first day. Most interns break even." An MD
appears: "I'm Eric. See you tomorrow." End-day fade. Profile setup,
mode picker, etc., happen on day 2 when the player has *earned the
right to care*.

**UI/UX (80w).** Single-column, mobile-first. Countdown in Playfair
60px gold. Chart fills 60% of viewport. Brief is two sentences in
serif body. Trade panel is sticky-bottom with one slider, one toggle,
one input, one CTA. MD's line appears in a chat-bubble overlay with
voiced-actor Inter italic. No nav bar, no menu, no settings. Skip
button hidden behind a "?" — discoverable but not advertised.

**Benchmark.** Wordle's onboarding (you play the puzzle on the
homepage; signup is optional). Duolingo's first-lesson-before-account
flow. Robinhood's "your first trade is free" gating.

**Files touched.** New: `src/components/onboarding/FirstTrade.jsx`.
Modified: `src/App.jsx` (gate first-time users to this screen instead
of `PlayerProfileSetup`), `src/state/playerProfile.js` (defer creation
until day 2), `src/components/PlayerProfileSetup.jsx` (becomes day-2
flow). Reuse: `src/engine/prices.js` (deterministic price path for the
demo trade), `src/utils/useSound.js` (playProfit on close).

**Why dramatic.** Doubles or triples day-2 retention via a single
screen change. Operationalises the Vision doc's opening scene.

**Risk.** Players who hate guided flows will perceive it as gating.
Mitigation: a skip-to-menu button visible after 15 seconds. Players
who fail the demo trade (random walks against them) will feel bad —
mitigation: bias the demo seed to a small positive outcome.

**Effort.** Medium. Estimated 5–7 builder-days. The hardest part is
the deterministic micro-price-path for the trade.

**Dependencies.** None — can ship first. Profile setup becomes a
day-2 flow rather than a day-0 gate.

---

#### Feature 2 — The 7-day onboarding arc

**Pitch.** Spread the "what is COmodex" tutorial across the first
seven days of play. Each day introduces one new layer: day 1 the
trade, day 2 the profile and the MD, day 3 the brief, day 4 the
journal, day 5 the second commodity, day 6 the daily mission, day 7
graduation and the choice of next mode. The player who plays for
seven days has *experienced* the full product; the player who plays
for one day has experienced the trade. Both feel complete at their
horizon.

**Problem (80w).** Today the product has no concept of "you are in
week one." Career drops the player at intern rank and runs the same
loop forever. The first 50 sessions are indistinguishable in tempo
from the second 50. The result: a new player either bounces in
session 1 (no scaffolding) or feels overwhelmed in session 3 (too
many systems exposed at once). There is no curated arc.

**Mechanics (180w).** A `state.onboardingDay` counter tracks the
player's onboarding day (1–7, then "graduated"). Each day on first
open, an `OnboardingChapter` overlay reveals: a one-sentence intent,
one new mechanic, one specific challenge to attempt today. Day 1:
"Place your first trade." Day 2: "Build your trader profile."
Day 3: "Read today's brief before you trade." Day 4: "Open the
journal and write one thesis." Day 5: "Trade a second commodity."
Day 6: "Complete today's mission." Day 7: "Graduate — pick your next
mode." Each chapter unlocks one feature in the UI (the journal nav
button appears in day 4, the second commodity tile in day 5, the
daily mission widget on the menu in day 6, the mode picker on day 7).
The graduation screen recaps: "You closed N trades, made $X, opened
Y commodities, built a 6-day streak. Welcome to the product." From
day 8 onward, the player is in the full game. Skip-able for returning
players via a "I've played before" toggle on day 1.

**UI/UX (80w).** Each chapter is a 1-screen Framer Motion overlay
with serif heading, body paragraph, single CTA. Progress bar at top
("Week 1 · Day 3 of 7"). The graduation screen is a Society Page
profile generated specifically for the player ("Aiden Walsh, 19, has
just completed COmodex's first week.").

**Benchmark.** Duolingo's first-week curriculum. Slack's
onboarding-tips-banner. Notion's "your first week with Notion" guide.

**Files touched.** New: `src/components/onboarding/Chapter.jsx`,
`src/data/onboardingChapters.js`. Modified: `src/state/store.jsx`
(onboardingDay state), `src/components/MainMenu.jsx` (gate features),
`src/components/CareerHub.jsx` (gate sub-routes).

**Why dramatic.** Converts a steep learning curve into a paced
revelation. Players who quit at day 1 still feel complete; players
who play 7 days feel they've "finished the tutorial" and are now
free.

**Risk.** Some players want the full product immediately. Mitigation:
the skip toggle on day 1.

**Effort.** Medium. ~4 builder-days for the framework, then content
for 7 chapters.

**Dependencies.** Feature 1 (the day-1 chapter *is* the 90-second
first trade).

---

#### Feature 3 — Trader DNA assessment

**Pitch.** Across the first 7 days of play, the product silently
measures the player's trading behaviour — how they size, how they
exit, how often they trade catalyst-driven vs technical, how
contrarian they are vs the cohort. At the end of week one, the
player is presented with their **Trader DNA**: a radar-chart visual
showing four axes (Aggressive ↔ Defensive, Contrarian ↔ Consensus,
Macro ↔ Technical, Patient ↔ Frequent) and one of 16 archetype
labels (e.g. "The Patient Contrarian", "The Macro Sprinter"). The
profile shapes downstream content: which missions appear, which
NPCs gravitate toward the player, which competitions are recommended.

**Problem (80w).** The QuickLife character builder *asks* the
player to declare their trader type before they've traded. The
answer is meaningless — a player who hasn't placed a trade cannot
know whether they're a contrarian or a momentum trader. The
declared `traderType` field on the profile becomes a wishful label
rather than a description. The product has *no* data about how the
player actually behaves, even though that data is trivially
collectible from the trade log. A measured DNA is more useful than
a declared one.

**Mechanics (180w).** Four behavioural axes, each computed from
trade-log telemetry over the first 7 days:

- **Aggressive ↔ Defensive:** mean position size as a percent of book.
- **Contrarian ↔ Consensus:** correlation of player position
  direction with cohort consensus from the daily brief.
- **Macro ↔ Technical:** ratio of trades opened in response to
  catalyst (macro) vs in response to chart pattern (technical), as
  declared in the journal entry or inferred from event timing.
- **Patient ↔ Frequent:** mean trades-per-day.

Each axis maps to a 0–100 score. The 4D space is partitioned into 16
named archetypes via simple quadrant logic. On day 7 the player is
shown their DNA: a radar chart in gold-on-deep-ink, the archetype
label in Playfair, and a one-paragraph description in body text.
DNA recomputes weekly (the player can see how it drifts). Downstream
systems read `state.traderDNA.archetype` and adapt: missions,
recommended competitions, MD dialogue tone, even the Society Page
template selection.

**UI/UX (80w).** Radar chart with four labelled axes, gold filled
polygon, on a deep-ink card. Archetype label below in serif 28px.
Description in body italic. A "share my DNA" button generates a
shareable card. Profile page surfaces a small DNA pill below the
trader name.

**Benchmark.** Spotify's annual personality. Strava's athlete type.
The Hogwarts house picker. Pokémon type charts.

**Files touched.** New: `src/engine/traderDNA.js`,
`src/components/TraderDNA.jsx`. Modified: `src/state/store.jsx`
(persist telemetry), `src/state/playerProfile.js` (read DNA),
`src/components/MainMenu.jsx` (DNA pill on chip).

**Why dramatic.** Identity becomes *earned* rather than *declared*.
The player sees themselves through data. The share artefact is
high-virality.

**Risk.** A player whose DNA reads "The Reckless Gambler" may feel
attacked. Mitigation: all labels are flattering or neutral — never
pejorative.

**Effort.** Medium. ~5 days for the engine + render + integration.

**Dependencies.** Feature 2 (the day-7 graduation surface is where
DNA debuts).

---

#### Feature 4 — University-first onboarding

**Pitch.** When a player signs up with a university email (e.g.
`@exeter.ac.uk`), the product auto-detects the institution and
offers a one-click join to that university's society league. Exeter
CTS players land in the Exeter league. Imperial Finance Society
players land in the Imperial league. The "your friend group plays
this" promise becomes structural rather than aspirational.

**Problem (80w).** Today, joining a society league requires an
invite link. New players who sign up cold (e.g. from a freshers' fair
QR code) have no path into the central social loop. They land in
solo Career mode and are functionally invisible to the society for
weeks until someone manually onboards them. The result: the league
populates slowly, the society loses its first-week energy, and the
new player feels like they're playing alone.

**Mechanics (180w).** A `universities` table maps email domain to
society league ID. When a player signs up with a known domain, the
auth callback creates their Supabase profile *and* enqueues an
invite to that society's annual league. On their first session, after
the 90-second first trade, the day-2 surface shows: "You signed up
with an Exeter email. The Exeter Commodity Trading Society's league
runs all year — would you like to join?" One-click join. The league
roster updates in real time; the freshly joined member sees their
position (last place) and the leaderboard ahead. A welcome
notification fires to the society's Discord webhook: "New member:
Aiden Walsh just joined the Exeter league." Existing members get the
social signal. For non-recognised domains, the screen instead offers
a "find a league" search and a "create your own" CTA.

**UI/UX (80w).** Day-2 banner above the main menu: gold-edged card
with university crest (where available), society name in serif,
member count and league status in metadata, two CTAs ("Join the
Exeter league" gold, "Browse other leagues" quiet). After joining,
the league appears as the first card in Online Competitive Mode.

**Benchmark.** LinkedIn's auto-suggest of your company. Slack's
"join your company workspace" flow. Strava's club auto-suggestions.

**Files touched.** New: `src/data/universities.js`,
`src/components/onboarding/UniversityJoin.jsx`. Modified:
`src/state/authContext.jsx` (post-signup hook), `supabase/migrations/`
(universities table), `src/modes/online/OnlineCompetitiveMode.jsx`
(auto-injected league).

**Why dramatic.** Solves the cold-start problem for societies.
Recruitment week → 100 freshers sign up → 100 land directly in the
society league → 100 see each other on the leaderboard within an
hour of signing up. The social loop is structural, not aspirational.

**Risk.** Email-domain spoofing (low — Supabase already verifies the
email). University ambiguity (`@cam.ac.uk` covers multiple
societies). Mitigation: a tie-break picker.

**Effort.** Medium. ~4 days for the data layer, hook, and UI.

**Dependencies.** Backend (Supabase universities table), Online
Competitive Mode shipping league creation.

---

#### Feature 5 — The Trader Profile page

**Pitch.** Today the player profile is a 48px chip on the main menu.
It should be a *page*. A real surface — `/profile/{username}` — that
renders the player's avatar at hero size, their Trader Tier, their
Trader DNA radar, their lifetime stats (total trades, total P&L,
career retirements, league wins), their badge case (55 achievements
with locked/unlocked state), their Hall of Fame entries (retired
traders), their active leagues, and a "shareable card" export. The
profile is visible to league rivals and is the destination of any
"tap on a player name" interaction.

**Problem (80w).** A 48px chip cannot carry identity for a four-mode
product with a year-long arc. Identity needs *real estate*. Today,
when a player wants to see "who am I as a trader," there is no
single screen that aggregates the answer. Achievements live in a
Career drawer. Trader Tier lives in a pill. Career retirements live
in localStorage with no UI. Tycoon AUM lives in the Tycoon firm
screen. The player cannot point at "this is me" and show it to a
friend.

**Mechanics (180w).** A new route `/profile` (and
`/profile/{username}` for viewing other players, post-backend).
Rendered as a long-scroll page with five sections: hero (avatar at
160px, name in Playfair 48px, Trader Tier badge prominent, "joined
{month} {year}" metadata), DNA (radar chart + archetype label),
lifetime stats (a 6-stat grid: trades, P&L, retirements, league wins,
tycoon AUM peak, achievements unlocked), badge case (55 achievement
tiles, locked/unlocked, sorted by category, with a tooltip-on-hover
unlock condition), Hall of Fame (legacy traders the player has
retired or bankrupted, displayed as little tombstones with epitaphs),
active league memberships (each with current rank). Bottom of page:
a single "Share my profile" CTA that opens an export dialog.

**UI/UX (80w).** Modern luxury fintech — all tokens.js. Hero on the
warm-dark surface (`#14110A`). Stats grid uses the typographic numLg
ramp (28px) for numbers. Badge case is a 5-column grid on desktop,
2-column on mobile. Hall of Fame uses small serif-italic typography
on a slightly muted surface to feel "archival." Page is mobile-first
and works as the destination for the menu chip tap.

**Benchmark.** Strava athlete profile. GitHub user page. Steam profile.
PlayStation profile.

**Files touched.** New: `src/components/profile/ProfilePage.jsx`,
`src/components/profile/BadgeCase.jsx`,
`src/components/profile/HallOfFame.jsx`. Modified:
`src/components/MainMenu.jsx` (chip routes to profile, not setup),
`src/App.jsx` (add `/profile` route).

**Why dramatic.** Gives identity a *place* — solves the
"my avatar is a 48px disc" problem. Makes the 55 achievements visible
for the first time. Makes Hall of Fame a real surface, not a
data-structure-only feature. Becomes the primary share target.

**Risk.** A profile page that looks empty for a new player is
demotivating. Mitigation: empty-state copy explicitly frames it as
"your profile fills up as you play" with placeholder slots.

**Effort.** Medium-large. ~7 builder-days for the page + 3 sub-
components.

**Dependencies.** Feature 3 (DNA radar). Feature 7 (Society Page as
profile, batch 3). Trader Tier (already shipped).

---
### Batch 2 — Retention loops (Features 6–10)

These five features answer "why am I back tomorrow?" They are the
scheduled outbound + scheduled inbound + streak architecture that
turns a product from "thing I check when I remember" into "thing I
check at 8:30am every weekday."

---

#### Feature 6 — The Daily Ritual

**Pitch.** Every player, every day, sees the same single screen on
open: today's market open, today's catalyst, today's mission, today's
mood. One screen, one minute, every day. Like Wordle for finance.
The screen is *the* product entry point — main menu becomes a sub-
surface accessed *from* the daily ritual rather than the other way
around. The player who plays this screen has played the product;
everything else is bonus depth.

**Problem (80w).** Today the player opens the app and sees a menu of
three doors. Decision fatigue starts immediately. There is no
single "this is what's happening today" surface. The product has
no daily *anchor* — a player cannot tell at a glance whether today
matters more than yesterday. Compare to Wordle (one puzzle a day),
Strava (today's activity prompt), Robinhood (today's portfolio at
the top). All have a daily heartbeat. COmodex has a menu.

**Mechanics (180w).** A new top-level surface, `/today`, is the
default landing for any authenticated user. The screen has four
sections, each one card high:

1. **Today in the market.** Top three commodity moves with deterministic
   daily price action, a one-line color commentary ("Crude up 2.3% on
   inventories; copper flat; gold testing 1923."), and a single CTA
   "Go to your desk."
2. **Today's catalyst.** The big event of the day across all leagues
   ("FOMC at 18:00 GMT. Three of your four leagues hold rate
   exposure.") with a "watch the print" CTA.
3. **Today's mission.** The daily mission card (deterministic per
   player × date). Plain text mission, completion progress, share
   button.
4. **Today's mood.** A small auto-generated paragraph in CommodTimes
   voice summarising the player's state across modes ("Your firm
   gained $48k overnight. Your Maths Department league rival passed
   you yesterday. Crude desk is waiting.").

Streak counter in the top-right corner. Tap any card to deep-link
into the relevant mode.

**UI/UX (80w).** Mobile-first. Four cards stacked vertically. Hero
typography for "Tuesday, 19 May" in Playfair 32px. Streak counter
gold pill top-right. Cards use tokens.js. Animations stagger in on
load. The whole page is no taller than 1.5 viewports on mobile —
deliberately compact.

**Benchmark.** Wordle. The morning brief in any finance newsletter.
The "today" tab in modern wellness apps.

**Files touched.** New: `src/components/today/TodayHub.jsx`,
`src/components/today/MarketCard.jsx`,
`src/components/today/CatalystCard.jsx`,
`src/components/today/MissionCard.jsx`,
`src/components/today/MoodCard.jsx`. Modified: `src/App.jsx` (default
authed route is `/today`, not `/menu`), `src/components/MainMenu.jsx`
(becomes `/modes` accessed from a button on Today).

**Why dramatic.** Establishes the daily heartbeat. Every other
retention feature in this batch (streaks, push, morning brief) hangs
off this screen. The single highest-leverage retention move.

**Risk.** Players who hate "homepage hubs" want to dive straight in.
Mitigation: a "skip to my last mode" affordance in the corner.

**Effort.** Medium. ~5 days for the hub + cards.

**Dependencies.** Daily Mission engine (already partial in
codebase), catalyst calendar data, basic cross-mode state aggregator.

---

#### Feature 7 — Streak counter (Strava-style)

**Pitch.** A persistent visible streak — "you've opened COmodex 14
days in a row" — visible on every screen of the product, prominently
on the Today hub, on the profile, on the menu chip. Breaking a
streak doesn't penalise the player; restarting one is what matters.
Streaks become a private commitment device that drives the single
strongest retention behaviour in modern consumer software.

**Problem (80w).** Today the codebase has a `state.bestMissionStreak`
field referenced by two relationships achievements (week 7 streak,
month 30 streak), but no UI shows the current streak anywhere. The
streak data exists; the streak *feeling* does not. A player who plays
6 days in a row has no way to know they're on a streak, no way to
feel pride about it, and no incentive to play day 7. The most-proven
retention mechanic in consumer software ships in COmodex as a dead
field.

**Mechanics (180w).** Two streak counters, both persisted to
Supabase once backend lands, localStorage in the meantime:

- **Visit streak.** Increments by 1 for every distinct UTC day on
  which the player opens the app. Resets at 0 if the player misses a
  full day. Computed at app boot.
- **Trade streak.** Increments by 1 for every distinct UTC day on
  which the player closes at least one trade in any mode. Resets at 0
  on a missed day.

Each streak has a current value, an all-time best, and a "last broken
on" date. The Today hub renders both as gold pills. The profile page
shows both as hero stats. The menu chip shows the visit streak.
Streak-break is silent (no penalty modal, no shame language) — just
the counter resetting to 0 with a small "fresh start" pulse animation
on the first day back. Streak milestones (7, 14, 30, 60, 100, 365)
trigger a celebration toast + sound + share-card prompt. Achievements
already pegged to streak fields get re-wired to the new engine.

**UI/UX (80w).** Gold pill on every relevant surface. "14 day streak"
in JetBrains Mono with a small flame emoji prefix (use sparingly,
not on every UI — earned brand element). On milestone days, the pill
gets a brief gold-glow animation. Streak-break is a quiet "Day 0 →
Day 1" transition with no judgement copy.

**Benchmark.** Strava streak. Duolingo streak. Snapchat snapstreak.
Wordle streak.

**Files touched.** New: `src/engine/streaks.js`,
`src/components/shared/StreakPill.jsx`. Modified:
`src/state/playerProfile.js` (persist streak state),
`src/state/store.jsx` (trade streak increment on close), Today hub
and Profile page (render pills).

**Why dramatic.** The single strongest retention mechanic in the
consumer-software canon. Costs almost nothing to ship. Returns
compound.

**Risk.** Streak anxiety (the dark pattern). Mitigation: no
"freezes" sold, no penalty, no shame language. Just the number.

**Effort.** Small-medium. ~3 days for the engine + UI.

**Dependencies.** Backend (eventually) for cross-device streaks.

---

#### Feature 8 — Web Push notifications

**Pitch.** Once permission is granted, the product can reach the
player on their lock screen even when the tab is closed. Three
permanent notification triggers ship first: morning brief (8:30am
local), daily mission live (12:00 local), and friend-action
("Marcus just passed you in the Maths Department league"). The
product gains the *outbound* channel it does not have.

**Problem (80w).** Today the product has zero outbound. A league
shock that fires while a player is offline produces no signal. A
friend who passes the player on the leaderboard produces no signal.
A weekly Power Rankings published Sunday at 7pm produces no signal.
The player has to *remember* to open the product. For 200 society
members to all engage at vaguely the same cadence — necessary for
league liveness — at least *some* of them have to be pulled back.
There is no pull mechanism.

**Mechanics (180w).** Use the Web Push API (works on Android Chrome,
desktop Chrome/Edge/Firefox; iOS Safari only on installed PWA). The
permission ask is *deferred* — never on the auth screen, never on
day 1. The first ask is on day 7 graduation, framed as "Want the
morning brief delivered at 8:30am?" with a clear yes/no. Permission
once granted enables three triggers initially:

- **Morning brief (8:30am local).** A one-line headline summarising
  today's catalyst across the player's modes. ("FOMC today. Two of
  your leagues are positioned for it.")
- **Daily mission live (12:00 local).** "Today's mission: catch a
  +3% move on natgas without buying calls." Tap to open Today hub.
- **Friend-action.** Fired by Supabase realtime trigger when a
  league rival passes the player on the standings. Throttled to max
  3/day per user.

Backend uses a Supabase Edge Function with VAPID keys; client
registers the service worker for push. Settings page (new) lets the
player toggle each trigger independently and quiet hours.

**UI/UX (80w).** Native push UI (no in-app component). In-app:
notification permission status pill on the profile/settings page.
"Quiet hours" toggle (10pm–7am defaults). Each notification has a
deep link to the relevant screen. Notification copy is editorial,
in voice — not "🔔 New activity!" but "Marcus just took 1st. You're
3rd."

**Benchmark.** Strava notifications ("Marcus completed a 5k run").
Robinhood ("Your watchlist: AAPL is up 4%"). Wordle ("Today's puzzle
is live").

**Files touched.** New: `src/lib/push.js`, Supabase Edge Function
`supabase/functions/push-notify/`, `src/components/settings/
NotificationSettings.jsx`. Modified: `public/sw.js` (push event
handler), `src/components/onboarding/Chapter.jsx` (day 7 ask).

**Why dramatic.** First outbound channel the product has ever had.
Unlocks every other retention feature in this batch.

**Risk.** Permission denials are sticky — bad first ask kills the
channel forever. Mitigation: never ask on day 1; ask only after the
player has experienced value.

**Effort.** Large. ~8 days for the full stack (client + service
worker + edge function + VAPID setup + settings UI).

**Dependencies.** Supabase backend, Edge Functions enabled.

---

#### Feature 9 — Morning brief email

**Pitch.** Every weekday at 8:30am UK time, every active player who
opted in receives an editorial email: today's catalyst, top story
from yesterday's CommodTimes, their leagues' standings overnight,
their firm's overnight P&L (Tycoon), and one "what to watch today"
line in CommodTimes voice. A one-minute read. Bookmark-able. Free
inbox real estate the product is currently leaving on the table.

**Problem (80w).** Email is the highest-trust, lowest-friction
outbound channel in consumer software. The product uses email *only*
for Supabase magic links. It is invisible in inboxes the rest of the
year. Compare to the Hustle, Morning Brew, or any finance newsletter
the target audience already opens daily. The trading-curious
university student wants a morning briefing. The product trivially
produces one (it's already in CommodTimes). It just doesn't send it.

**Mechanics (180w).** A daily Supabase scheduled function runs at
8:00am UK, generates a per-player email digest, and dispatches via
Resend or SendGrid. The digest combines:

- **Today's catalyst** (the day's biggest scheduled event from the
  catalyst calendar).
- **Yesterday's top CommodTimes story** (highest-importance article
  from the player's career CommodTimes log).
- **League standings overnight** (one line per active league:
  "Maths Department: you're 3rd, Marcus is 1st, +£840 lead.").
- **Tycoon overnight P&L** (one line if the player has a firm).
- **What to watch** (one editorial sentence per day, written in
  CommodTimes voice).

Subject line is dynamic per day: "Today: FOMC. You're long crude in
three leagues." or "Quiet morning. Sit tight." Footer has one-click
unsubscribe and a "open COmodex" CTA. Branded HTML template with
Playfair / Inter / gold-on-deep-ink. Tracking pixel for open rate.

**UI/UX (80w).** Email-only feature. Inside the app: a
"Daily brief preferences" panel in settings (time of day, opt-in/out
per content block, weekday-only vs daily). A preview button shows
what the next email will look like.

**Benchmark.** Morning Brew. The Hustle. Robinhood Snacks. Substack
daily.

**Files touched.** New: Supabase function `supabase/functions/
daily-brief/`, email template `supabase/functions/daily-brief/
template.html`, `src/components/settings/BriefPreferences.jsx`.

**Why dramatic.** Daily inbox presence. The cheapest, highest-trust
retention channel in software.

**Risk.** Spam reputation if too aggressive. Mitigation: opt-in only,
quiet weekends by default, one-click unsubscribe.

**Effort.** Medium. ~5 days for the function + template + preferences.

**Dependencies.** Email provider (Resend recommended), Supabase
backend, CommodTimes data available server-side.

---

#### Feature 10 — Re-engagement for lapsed players

**Pitch.** A 7-day re-engagement sequence for players who haven't
opened the app in 7+ days. Three touches: day 7 ("we miss you, here's
what you missed"), day 14 ("your league rival just won the season —
here's the writeup"), day 30 ("one final note — your slot is held").
Each is a beautifully designed, in-voice email or push. The
recovered-player rate from this sequence is, in benchmark products,
on the order of 15–25% — enormous lever for a young product.

**Problem (80w).** Today, a player who lapses is gone. There is no
re-engagement system. The product has no view of "this player has not
opened the app in 14 days," because there is no event log on the
backend to read. A lapsed player is invisible to the product, and the
product is invisible to the lapsed player. The funnel leaks at every
step and the only patch is the player's own guilt.

**Mechanics (180w).** Supabase tracks `last_active_at` per user.
A daily scheduled function selects users where `last_active_at` is
exactly 7, 14, or 30 days ago and dispatches the relevant email.
Content per touch:

- **Day 7 — "What you missed."** Short editorial: top CommodTimes
  story you didn't read, your league standings if you have any,
  your Tycoon firm's drift. CTA: "Come back."
- **Day 14 — "Your league finished without you."** If the player was
  in an active league that ended in the window, send a recap with
  the winner's narrative and a "you finished {rank}/{total}" line.
  If still active, "Marcus is now 1st by £4,400. There's still time."
- **Day 30 — "We're holding your seat."** A final, low-pressure
  email: your Career save is preserved, your firm is preserved, your
  league memberships are preserved. "Sign back in any time."

After day 30, no further re-engagement until next sign-in. All
emails are opt-out-by-default for marketing but transactional for
"your league finished." Web push parallel for the same triggers.

**UI/UX (80w).** Pure outbound — email + push. In-app: a "you've
been away 12 days — here's what changed" digest on the first
sign-in after a lapse, similar to the existing `WhileYouWereAway.jsx`
but cross-mode and editorial.

**Benchmark.** Duolingo's "we miss you" owl. Strava's "your friends
have been busy." Netflix's "continue watching."

**Files touched.** New: `supabase/functions/reengagement/`,
`src/components/ComeBackDigest.jsx`. Modified: `src/state/
authContext.jsx` (stamp last_active_at).

**Why dramatic.** Recovers ~20% of churn — for a year-long product,
this compounds dramatically.

**Risk.** Spam perception. Mitigation: only 3 touches, beautifully
written, easy unsubscribe.

**Effort.** Medium. ~4 days for the function + templates + digest
component.

**Dependencies.** Email provider, Supabase scheduled functions,
Feature 8 (push) for the parallel channel.

---
### Batch 3 — Sharing & society (Features 11–15)

These five features answer "how does my play become my friends'
play?" They are the recruitment story, the virality engine, and the
society-as-product surface. The first three are share artefacts; the
last two are the society infrastructure.

---

#### Feature 11 — COmodex Wrapped

**Pitch.** Once a year, every active player receives a
Spotify-Wrapped-style narrative recap of their COmodex year. Twelve
slides, auto-generated, irresistibly shareable: "You traded 247 days.
Your best week was the second week of October. You retired one career
and started two. Your favourite commodity was copper. Your trader
DNA matured from 'Hot-Hand Macro Sprinter' to 'Patient Contrarian.'
Your league rival became your friend." Each slide a 1080×1920 share
card with the COmodex brand. Drops every December 1st.

**Problem (80w).** The product has *no* narrative recap. The Vision
doc explicitly names this gap ("three retired Careers archived as
exportable PDFs — her trading memoir"). The player who has played
COmodex for 12 months has no annual artefact. The product fails to
*celebrate* the player. Worse: the lack of an annual moment means
the product has no recurring "talk about COmodex" moment in the
calendar. Spotify owns December because Spotify made December theirs.

**Mechanics (180w).** A scheduled function fires December 1st of
each year (or the player's anniversary, configurable) and generates
a personalised Wrapped report from server-side trade telemetry.
Twelve narrative slides:

1. "Your year in COmodex" (welcome — total days played, total
   trades, hero number).
2. "Your favourite commodity" (top-traded commodity + tonnage in
   notional terms).
3. "Your trader DNA — then and now" (DNA radar 12 months ago vs
   today, animated transition).
4. "Your best day" (biggest single-day P&L with the date and the
   trade that drove it).
5. "Your worst day" (frame as character-building, with editorial
   line).
6. "Your retirements" (Hall of Fame for careers retired this year).
7. "Your firm" (Tycoon AUM trajectory).
8. "Your leagues" (wins, near-misses, the rival you most often
   passed).
9. "Your society" (your university league summary).
10. "Your archetype reveal" (final DNA archetype, with a flattering
    one-paragraph editorial).
11. "What you taught the desk" (the achievement that took you the
    longest to earn).
12. "Welcome to next year" (preview of upcoming features + a "share
    your year" CTA).

Each slide is also exported as a 1080×1920 PNG via server-side
rendering (Satori or Resvg).

**UI/UX (80w).** Full-screen modal, swipe-through. Cinematic
typography — Playfair display at 80px on hero numbers. Animated
backgrounds (subtle particle gold). Music optional (use synthesised
sound on slide transition). Share button on every slide. End slide
CTA: "Share your year." Generated assets land in the player's
profile under "Wrapped" section.

**Benchmark.** Spotify Wrapped. Strava Year-in-Sport. Apple Music
Replay.

**Files touched.** New: `supabase/functions/wrapped/`,
`src/components/wrapped/WrappedFlow.jsx`,
`src/components/wrapped/Slide.jsx`, 12 slide templates. Modified:
`src/components/MainMenu.jsx` (Wrapped banner during reveal week).

**Why dramatic.** Annual marketing event the product owns. The
single most-shared artefact in the product, in benchmark patterns.

**Risk.** First-year players have thin data — slides will feel empty.
Mitigation: first-year flavour copy emphasises "starting your story."

**Effort.** Large. ~12 builder-days for the function + flow + 12
slides + server-side image generation.

**Dependencies.** Backend (Supabase), server-side render
infrastructure, robust trade telemetry.

---

#### Feature 12 — Weekly recap card

**Pitch.** Every Sunday at 6pm UK, every active player receives a
weekly recap card: a single beautifully-designed 1080×1920 share
artefact summarising their last 7 days across all modes. Best trade,
worst trade, league movement, mission completion count, streak
status, one editorial sentence. The Wordle-week-recap of trading —
small enough to ship every week, designed enough that players want
to share it.

**Problem (80w).** Today the product produces a weekly report
inside Career (`weeklyReport.js`) but it's locked inside the mode,
generated only at session time, and has no share format. The Sunday
Power Rankings feature in FEATURES.md is league-only. Tycoon has no
weekly. The player has no cross-mode weekly summary, and no way to
share what one week of COmodex *felt* like. Compare to NYT
Connections' clean week-share format — a tiny piece of design that
drives massive organic distribution.

**Mechanics (180w).** Sunday 6pm UK, a Supabase function generates
a per-player weekly card from the last 7 days of activity:

- **Hero stat:** total P&L delta for the week across all modes.
- **Best trade:** commodity, direction, P&L, one-line setup.
- **Worst trade:** same shape, framed honestly.
- **League movement:** "You moved from 4th to 2nd in the Maths
  Department" (top movement across the player's leagues).
- **Mission completion:** "5 of 7 daily missions completed."
- **Streak:** "Day 21 of your visit streak. Nice."
- **One editorial sentence:** in CommodTimes voice, summarising the
  week ("A patient week — small wins, no blow-ups, position
  building for the FOMC.").

Card is rendered as a static PNG on the server (Satori) and
delivered three ways: as an in-app modal on first Sunday-evening
open, as an email attachment, and as a push notification with the
card as the rich-notification image.

**UI/UX (80w).** Portrait 1080×1920. Hero number top-third in
Playfair 120px gold. Three middle cards in serif headlines + mono
numbers. Streak pill bottom-right. COmodex wordmark + week number
("Week 19, 2026") in footer. Watermark is unobtrusive — the card
travels on its own typography.

**Benchmark.** NYT Connections week recap. Wordle stats card.
Strava weekly summary.

**Files touched.** New: `supabase/functions/weekly-card/`,
`src/components/weekly/WeeklyCardModal.jsx`. Modified: email
template inventory adds weekly card.

**Why dramatic.** Every week, every player produces a high-quality
share artefact. Compounds the recruitment story.

**Risk.** Sunday-evening cadence may clash with other apps' weekly
sends. Mitigation: configurable day/time.

**Effort.** Medium. ~5 days for the function + render + modal.

**Dependencies.** Server-side rendering, robust weekly telemetry,
Feature 6 (Today hub for in-app surface).

---

#### Feature 13 — Career Memoir PDF

**Pitch.** When a career retires (via the retirement screen,
bankruptcy, or scandal), the player is offered to download a
**beautifully designed PDF memoir** of that career — a multi-page
artefact in the CommodTimes/FT supplement design language. Cover,
hero stats, timeline of promotions and city moves, ten best trades
with annotated charts, MD letters received, Society Page profiles
written about them, a closing letter in the voice of the desk. The
artefact a player keeps after the product itself is closed.

**Problem (80w).** Today, retirement triggers `RetirementScreen.jsx`
and saves a `legacyTrader` to localStorage. The career is preserved
*as data*. It is not preserved as a *thing the player owns*. The
Vision doc explicitly imagines "three retired Careers archived as
exportable PDFs — her trading memoir" as a year-2 surface. The
infrastructure (career timeline, closed trades, Society Page
articles, MD letters) all exists. The export does not.

**Mechanics (180w).** On retirement, the player sees a new screen:
"Your career memoir is ready. Download as PDF." Clicking opens a
preview of the memoir (rendered in-browser via React → HTML),
followed by a "Download PDF" button that fires a server-side render
(Puppeteer or similar) and returns the file. The memoir is ~24
pages and includes:

1. **Cover** — full-bleed Playfair "The {Name} Memoir" with portrait
   silhouette and dates ("2026–2030, Goldman to Sterling Macro").
2. **Hero stats** — total trades, lifetime P&L, peak rank, cities
   worked, best trade.
3. **Career timeline** — promotions and firm moves, narrated.
4. **Ten best trades** — each with annotated chart and the player's
   thesis.
5. **MD letters** — every mentor letter received, reproduced verbatim
   in serif italic.
6. **Society Page profiles** — every Society Page article the
   player triggered, in CommodTimes design.
7. **The closing letter** — auto-generated in the voice of the
   final MD: "Dear {Name}, you arrived at this desk in 2026..."

The PDF is saved to the player's profile Hall of Fame and emailed.

**UI/UX (80w).** Preview is a long-scroll page in the app, designed
to look identical to the PDF. Download triggers the server render.
Final file is ~5MB, A4-sized, designed for print or share. Cover is
the most opulent — the artefact's job is to be screenshot-worthy
even from a thumbnail.

**Benchmark.** Spotify-Wrapped PDF export. Strava's annual recap
PDF. Field Notes journal style.

**Files touched.** New: `supabase/functions/memoir-render/`,
`src/components/memoir/MemoirPreview.jsx`, page templates. Modified:
`src/components/RetirementScreen.jsx` (download CTA), Profile page
(Hall of Fame surfaces downloadable memoirs).

**Why dramatic.** Year-2 player has 3 of these on their shelf
(metaphorically). The product becomes something you *keep*, not
just play.

**Risk.** Server render cost. Mitigation: render once, cache by
career ID.

**Effort.** Large. ~10 builder-days for the templates + render
pipeline + email.

**Dependencies.** Server-side render, robust career state archive.

---

#### Feature 14 — Society dashboard

**Pitch.** Each university society (Exeter CTS first) gets a
dedicated **dashboard** visible to all society members and editable
by society officers. The dashboard renders: total members, recent
joiners, current league standings, weekly Power Rankings, an event
calendar (society night, workshops, the Exeter Cup final), an
officer-curated featured story ("Trader of the Month"), and a
Discord webhook integration that posts dashboard updates to the
society Discord. The society becomes a *first-class entity* in the
product rather than a tag on a league.

**Problem (80w).** Today, the Exeter CTS exists only as a notional
league. There is no "society page," no officer tools, no
society-level surface. Officers cannot see member activity. New
members cannot find the society's events. The society loses the
chance to feel *real* inside the product. For the product's vision
("the society is your WhatsApp group"), the society needs structure.

**Mechanics (180w).** A new top-level surface, `/society/{slug}`,
renders the dashboard. Schema:

- **Society profile** — name, crest, founding year, member count.
- **Officer roster** — committee members with roles (President,
  Treasurer, Trading Lead, Events Lead).
- **League surface** — current Exeter Cup standings (if active),
  past Cup winners.
- **Events calendar** — society nights, workshops, guest speakers,
  Cup final dates. Events can have RSVPs.
- **Featured story** — officer-curated weekly highlight ("This week:
  Aiden Walsh closes a 4-day copper conviction trade.").
- **Discord webhook** — dashboard changes auto-post to a configured
  Discord channel.

Officers have an `/officer` mode with edit privileges: pin posts,
schedule events, post Trader of the Month, manage Cup rules. Members
read-only. Backend tables: `societies`, `society_members`,
`society_events`, `society_posts`.

**UI/UX (80w).** Hero card with crest and member count. Tabs:
Standings, Events, Stories, Members. Officer tools surface as an
additional tab with edit affordances. Mobile-first — designed to be
opened from a Discord link.

**Benchmark.** Discord servers. Strava clubs. Reddit subreddits.
University society pages on freshers' fair platforms.

**Files touched.** New: `src/modes/society/SocietyDashboard.jsx`,
`src/modes/society/OfficerTools.jsx`, Supabase tables. Modified:
auth post-signup (society auto-assign per Feature 4).

**Why dramatic.** Makes the society a *thing inside the product*.
Officers (the most-engaged 5%) get tools that make them want to
keep playing. New members find the society immediately.

**Risk.** Permissioning complexity. Mitigation: keep officer scope
narrow at v1 (post Trader of the Month, schedule events, pin one
story).

**Effort.** Large. ~10 days for tables + dashboard + officer tools.

**Dependencies.** Supabase backend, Feature 4 (university routing),
Discord webhook setup per society.

---

#### Feature 15 — Hall of Fame

**Pitch.** A persistent, browsable surface — `/hall-of-fame` — that
records every retired Career across the entire society, every dead
firm in Tycoon, every league season winner, and every Competition
champion. Inductees have names, headstones with epitaphs, and
clickable profiles. The Hall of Fame is the *cultural memory* of the
society — the thing year-3 members talk about and year-1 members
aspire to. Today, this data exists in fragments across localStorage.
It should be a destination.

**Problem (80w).** Three pieces of memorial-eligible data exist
today: legacy traders (localStorage roster), league season winners
(in league state), tycoon firms that hit bankruptcy or peak AUM
(firmEngine.js). None has a UI. None is browsable. None is shared.
For a society-driven product whose primary social currency is
*history* ("remember when Aiden retired with the copper desk?"), the
absence of a Hall of Fame is a strange omission.

**Mechanics (180w).** A new top-level route, `/hall-of-fame`,
renders four collections:

- **Retired traders** — every Career retirement across the society
  (after backend lands), sortable by final equity, peak rank,
  signature commodity, retirement date. Each tile shows name,
  portrait silhouette, dates ("2026–2030"), final rank, and a
  one-line epitaph generated from the legacy_trader record.
- **Dead firms** — Tycoon firms that bankrupt or sell. Each tile
  shows the firm name, peak AUM, founder name, cause of demise.
- **League season winners** — every league season ever ended,
  showing the winner, league name, season dates, winning equity.
- **Competition champions** — every Competition closed, with
  winner.

Filterable by university, by year, by mode. Each tile is clickable
into a full profile view. The "your" toggle filters to entries
relevant to the current player. Inductions trigger a Society Page
article and a CommodTimes mention.

**UI/UX (80w).** Long-scroll archival design. Serif typography
throughout. Muted gold-on-warm-dark surface (`#14110A`) — feels
*historical*. Cards have a slight border emboss. The "Retired
Traders" section is the visual anchor — designed like a real
cemetery directory in a Victorian church register.

**Benchmark.** Football Manager Hall of Fame. Cricket Hall of Fame
sites. Dwarf Fortress legends mode (web frontend).

**Files touched.** New: `src/components/hof/HallOfFame.jsx` and
sub-components for each collection. Modified: backend tables for
each entity, Profile page (links to player's HoF entries).

**Why dramatic.** Makes society history *visible*. Inductions
become events. The 3-year veteran has a real shrine.

**Risk.** Empty-state — at launch, the Hall has nothing in it.
Mitigation: seed with fictional historical entries ("inaugural
inductees from the 2024 society").

**Effort.** Medium-large. ~7 builder-days.

**Dependencies.** Backend persistence for each entity type, Feature
14 (society scoping).

---
### Batch 4 — Design system, feel & platform (Features 16–20)

The last five features are the *craft layer*: a visual sweep, a sound
sweep, a micro-interaction sweep, a Capacitor wrap, and a measurement
layer. None of these are "new features" by player perception — they
are the difference between a product that *works* and a product that
*feels alive*. They are the bridge to App Store credibility.

---

#### Feature 16 — Full visual sweep (tokens.js everywhere)

**Pitch.** Apply `src/styles/tokens.js` to every component in the
product — Career's ~80 files, Tycoon's ~25, the QuickLife builder, the
shared components, the auth screen. End the visual bifurcation. Every
screen of the product looks like 2026. Every screenshot the product
generates is on-brand. The luxury fintech identity becomes consistent
end-to-end instead of fragmented across two design generations.

**Problem (80w).** Per Section 1.5: tokens.js is adopted in ~12 of
~200 components. The rest use a mixture of legacy Tailwind classes
(`text-gold`, `text-h`, `text-data`, `text-micro`), hex literals, and
the original QuickLife visual idiom. Crossing a mode boundary feels
like crossing a brand boundary. Screenshots taken from Career (the
deepest mode) look the worst. Every other feature in this document
is competing with the impression that the product is "kind of half
done."

**Mechanics (180w).** Phased sweep across four batches:

1. **Auth + onboarding + main menu** (~10 files). Highest ROI — first
   impression. Adopt tokens fully; rewrite AuthScreen, the new
   90-second first trade, the 7-day onboarding overlays.
2. **Career desk + DailyLoop + sub-routes** (~40 files). Highest
   surface time. Replace `card` → `cls.card`, `text-h` → tokens.type
   ramp, `btn-primary` → `cls.ctaPrimary`. Mechanical work; no logic
   changes.
3. **Tycoon + Online Competitive remainder** (~30 files). Sweep
   complete; verify visual parity with the already-refreshed online
   surfaces.
4. **Long-tail components** (~120 files). Modal forms, settings
   sheets, error states, edge surfaces.

Each batch is a single PR (one builder, one reviewer). Migration is
mechanical and scriptable in places (a codemod can replace `text-h`
with the equivalent inline-style or tokens'-cls usage). Style audit
catches anything that slips through. By the end, the legacy `text-*`
custom Tailwind classes are deleted from `tailwind.config.js`.

**UI/UX (80w).** Output looks like the current Online Competitive
mode but applied to every screen. Spacing widens (legacy `p-3` →
`cardPad: p-6`), typography opens up (numbers in the 28px ramp),
buttons gain hover-lift via `mo.hoverLift`, cards gain the inset
white-1% highlight. No functional changes — only visual.

**Benchmark.** Linear, Notion, Stripe — products with strict design
system enforcement. Robinhood post-2023 redesign.

**Files touched.** ~200 components — virtually every file in
`src/components/` and `src/modes/`. `tailwind.config.js` (delete
legacy custom classes at end).

**Why dramatic.** Every other feature in this document looks 2× better
once shipped on top of a unified design system. Cheapest single
investment in *perceived* product quality.

**Risk.** Visual regressions in long-tail components. Mitigation:
phased rollout, per-PR visual review, screenshot diffs.

**Effort.** Very large. ~20 builder-days across the four phases.

**Dependencies.** None — can start immediately. Concurrent-safe with
other features.

---

#### Feature 17 — Sound design pass

**Pitch.** Wire the existing six procedurally synthesised sounds into
the ~30 moments across the product where sound *belongs*. Promotion
ceremony plays the career-defining fanfare. League standings flip
plays a short tick. Achievement unlock plays the profit ding. Tycoon
trader hire plays a satisfying click. The instruments are tuned; the
wiring is the work. Add a global mute toggle and a volume slider in
settings. The product *sounds* like a product for the first time.

**Problem (80w).** Per Section 1.6: useSound.js is consumed by 2 of
~200 components. The 6 sounds are good. The ceremonial moments are
silent. Premium consumer products *bank* moments with sound; COmodex
does not. The cost of fixing this is small — the systems exist —
and the perceived-premium delta is enormous.

**Mechanics (180w).** Identify ~30 moments across the product that
deserve sound:

- **playTick** — price update on chart, league standings flip, slider
  drag on trade size, every 5 minutes on the Today hub when market
  data refreshes.
- **playAlert** — incoming MD conversation, breaking news on
  CommodTimes, league shock event drops, friend-passes-you
  notification (in-app).
- **playProfit** — every profitable trade close, every league podium
  finish, every Competition top-10 finish, every achievement unlock.
- **playLoss** — every losing trade close (gentler version), stop-out
  fire, compliance flag, league shock against you.
- **playCareerDefining** — promotion ceremony, retirement screen,
  Tycoon firm IPO, league win, Trader Tier-up to Senior/Partner/Legend.
- **playEvent** — major catalyst fires (FOMC, OPEC), Society Page
  article publishes, daily mission completes.

Each consumer imports `useSound` and calls the appropriate function
on the trigger. Settings page adds a sound toggle and a volume slider
(0–100, stored in `state.audioVolume`). Mute survives reload via
localStorage.

**UI/UX (80w).** Sounds are *under the threshold of conscious
notice* but above the threshold of feeling absence. Volume defaults
to ~30% (subtle). First-launch: do not play any sound until the
player has interacted (browser autoplay policy). Add a one-line
"Sound on?" toggle in the onboarding day-7 graduation surface.

**Benchmark.** Robinhood's transaction confirmation. Apple Pay
clip-and-buzz. Strava's record-set chime. Hades' UI feedback.

**Files touched.** ~30 components consume useSound. New:
`src/components/settings/AudioSettings.jsx`. Modified:
`src/utils/useSound.js` (add volume parameter), various.

**Why dramatic.** The product gains a *signature sonic identity*.
Every banked moment compounds the premium feel.

**Risk.** Sound fatigue. Mitigation: gentle volumes, granular toggles
("trade sounds on, ambient sounds off").

**Effort.** Medium. ~5 builder-days for the wiring + settings + audit.

**Dependencies.** None.

---

#### Feature 18 — Micro-interaction layer

**Pitch.** A polish pass across the product that adds the small
animations and feedbacks that distinguish a hand-crafted product from
a workmanlike one: count-up numbers on stats (the P&L number animates
from old to new value rather than snapping), skeleton loaders on
async surfaces (no blank cards while data loads), page transitions
(modes cross-fade rather than hard-cut), Apple-Wallet-style card
physics on hero cards (slight 3D tilt on hover/touch), haptic
feedback on every CTA on supported platforms, optimistic UI on every
trade (the position appears immediately and reconciles after).

**Problem (80w).** Today the product mostly *snaps* — values change
instantly, cards appear without animation, async surfaces flash
blank then fill. The infrastructure for better is everywhere (Framer
Motion is imported in dozens of files) but the polish is uneven.
Some surfaces have it (the main menu doors lift on hover). Most do
not (the Career desk's P&L updates with no animation). The product
*feels* faster than it is *animates*.

**Mechanics (180w).** Six concrete sub-features:

1. **Count-up numbers** — a `<CountUp>` component that animates from
   the previous numeric value to the new one over ~600ms via spring
   easing. Used on every hero number (P&L, AUM, league rank, Trader
   Tier points). Built on react-spring or framer-motion.
2. **Skeleton loaders** — every async surface (league leaderboard,
   firm dashboard, Today hub) shows a skeleton placeholder matching
   the final layout while data loads. No blank-flashes.
3. **Page transitions** — mode boundaries cross-fade via Framer's
   AnimatePresence. Entering a mode is a 220ms ease-out fade.
4. **Apple Wallet card physics** — hero cards (career card, profile
   hero, Wrapped slides) have a subtle 3D tilt on mouse hover or
   touch drag, computed via the pointer offset.
5. **Haptic feedback** — CTAs call `navigator.vibrate(10)` on touch
   (10ms pulse). On Capacitor builds, use the native Haptics plugin
   for richer feedback (selection/medium/heavy).
6. **Optimistic UI on trade** — the position card appears in the
   open-positions list the instant the player clicks Place Trade,
   *before* the engine confirms. Reconciles silently on success.

**UI/UX (80w).** Each sub-feature is invisible when it works. The
*absence* of these features is what the player notices today; the
*presence* will be felt as "this product is fast and tactile" without
the player being able to point at why.

**Benchmark.** Linear's micro-interactions. Robinhood's count-up
P&L. Apple Wallet's card tilt. Any modern Apple consumer app.

**Files touched.** New: `src/components/shared/CountUp.jsx`,
`src/components/shared/Skeleton.jsx`, `src/components/shared/
TiltCard.jsx`, `src/lib/haptics.js`. Modified: virtually every
component that renders a number or async data.

**Why dramatic.** The product crosses the line from "workable" to
"feels expensive." This is the perceived-quality multiplier on top
of every other feature.

**Risk.** Animation cost on low-end devices. Mitigation: respect
`prefers-reduced-motion`.

**Effort.** Large. ~10 days for the framework + sweep.

**Dependencies.** Feature 16 (the visual sweep is the natural pair).

---

#### Feature 19 — Capacitor wrap (App Store presence)

**Pitch.** Wrap the React app in Capacitor and ship to the Apple App
Store and Google Play Store. The codebase ports without changes
(Capacitor is a thin native shell around the existing web app). The
product gains: App Store discoverability, native push notifications
(no Web Push permission friction), native haptics, native share sheet,
deep-link handling, a real splash screen, Touch ID / Face ID for
sign-in, and the trust signal of being "an app you install" rather
than "a website you bookmark." 2–3 weeks of work for years of
distribution upside.

**Problem (80w).** Per Section 2.8: the product is mobile-shaped but
App Store invisible. University students do not bookmark URLs; they
install apps. Web Push permission ask is friction-heavy on iOS
(requires installed PWA, easily dismissed). Native shell removes
that friction. The product as PWA is a *fine* secondary surface;
the product as App Store native app is the *primary* surface for
the target audience. Today's funnel skips this entirely.

**Mechanics (180w).** Capacitor (Ionic's native shell) wraps the
existing Vite-built React app:

1. **Install Capacitor.** `npm install @capacitor/core @capacitor/cli`
   plus iOS / Android platforms. Configure `capacitor.config.ts`
   with the app ID (`co.exetercts.comodex`), name, web directory.
2. **Wrap the web app.** Build the existing app, copy `dist/` into
   the native projects. Capacitor handles asset bundling.
3. **Add native plugins.** Push Notifications, Haptics, Share, App
   (deep links), Splash Screen, Status Bar.
4. **Wire native fall-through.** Where the web app uses
   `navigator.vibrate`, prefer the Capacitor Haptics plugin if
   available. Where Web Push is registered, prefer native push
   tokens. Where `navigator.share` is called, the native share
   sheet fires automatically.
5. **App Store assets.** App icon set (1024×1024 source). Splash
   screen designs. ~5 marketing screenshots per platform. Store
   listing copy (rewritten for app store voice).
6. **Submit.** TestFlight beta first, then App Store + Play Store
   review.

**UI/UX (80w).** No visual changes inside the app — same React
codebase. Native splash on launch (gold COmodex on deep ink,
matching theme color). Native push UI takes over from web push.
Touch ID / Face ID prompt on first sign-in.

**Benchmark.** Notion, Discord, Linear — all React-based apps that
ship native shells. Robinhood (originally a web wrapper).

**Files touched.** New: `capacitor.config.ts`, `ios/` and `android/`
native projects. Modified: `src/lib/haptics.js`,
`src/lib/push.js`, `src/lib/share.js` (native fallbacks where
available). Build config: `package.json` (new build scripts).

**Why dramatic.** App Store presence. Trust signal. Discovery
channel. Friction removal on push. The single highest-leverage
*platform* investment.

**Risk.** App Store review can reject (e.g. account deletion not
in-app). Mitigation: pre-empt all common rejection reasons.

**Effort.** Large. ~12 builder-days for wrap + plugins + assets +
submission. ~1 calendar week of review wait.

**Dependencies.** Apple Developer account ($99/year), Google Play
Console ($25 one-time), brand assets (icon, splash, screenshots).

---

#### Feature 20 — Analytics + error reporting layer

**Pitch.** Wire PostHog (or Mixpanel) for product analytics and
Sentry for error reporting across the entire product. Every user
action is tracked (anonymously by default, identified opt-in).
Every error is captured with stack trace, user context, and breadcrumbs.
The team gains the data it needs to actually answer "which features
matter, where do players drop off, what is breaking in production"
— questions currently answered by guesswork. The single missing
piece between "shipping features" and "shipping the *right* features."

**Problem (80w).** Today the product has zero measurement. No
funnels, no retention curves, no drop-off charts, no error capture
beyond console.warn, no event log. Every product decision is made
on intuition. For a product whose vision is "iterate fast against a
society's behaviour," this is flying blind. The cost of bad
decisions accumulates because the team cannot tell which decisions
were bad. Sentry/PostHog (or equivalents) are an evening of setup
for an order of magnitude better feedback loop.

**Mechanics (180w).** Two parallel integrations:

**PostHog (analytics).** Self-hostable or cloud. Wire a thin
`src/lib/track.js` wrapper:

- `track(event, props)` — fires a named event.
- `identify(userId, traits)` — links anonymous → identified post-
  login.
- `setProperties(props)` — sets per-user persistent traits.

Instrument key events: app open, auth complete, profile created,
first trade placed, daily mission completed, mode entered, league
joined, league won, retirement, share initiated, push opted in.
PostHog's funnel and retention dashboards give the team the data
they currently lack. Pre-built session replay (optional) shows
where players struggle.

**Sentry (errors).** Wire on app bootstrap with the standard
Sentry React SDK. Captures unhandled exceptions, React error
boundary catches, network failures. Breadcrumbs auto-collect from
console.log, navigation, fetch. Source maps uploaded on build for
readable stack traces. Slack webhook for high-severity errors.

GDPR-conscious: tracking is opt-out via settings, anonymised by
default until the user signs in.

**UI/UX (80w).** Invisible to the player when working. Settings page
adds an "Analytics & privacy" panel with a clear opt-out toggle and
a "what we track" link to a privacy policy.

**Benchmark.** Every modern product team uses some variant. PostHog
specifically: Vercel, Hugging Face, Y Combinator companies.

**Files touched.** New: `src/lib/track.js`, `src/lib/sentry.js`,
`src/components/settings/PrivacySettings.jsx`. Modified:
`src/main.jsx` (init), virtually every component that triggers a
trackable action.

**Why dramatic.** Without measurement, the next 100 features ship
blind. With measurement, the next 10 features can be the *right* 10
because the team can see what's working.

**Risk.** Privacy concerns. Mitigation: opt-out toggle visible,
anonymous-by-default, on-prem option for PostHog.

**Effort.** Medium. ~4 days for setup + instrumentation + privacy
controls.

**Dependencies.** None. Should ship before any other feature so
their impact is measurable.

---

*End of Section 3.*
## Section 4 — Player journey across modes

How the twenty meta features above shape a real player's experience
across the year. Four time horizons; the meta layer is the connective
tissue at each one.

### Day 1 — the new player

She sees a Freshers' Fair QR code with the COmodex wordmark on it.
She scans, signs up with her `@exeter.ac.uk` email (Feature 4 detects
the domain), confirms the magic link. Three seconds later she's on
the **90-second first trade** (Feature 1) — no menu, no character
builder, just a chart, a brief, and a CTA. She places the trade,
makes $2,400, sees the MD's line, and the day ends. *Total time on
product: 90 seconds.* The screen offers: "You signed up with an
Exeter email. The Exeter Commodity Trading Society's league runs all
year — would you like to join?" (Feature 4). She clicks join. She
sees her name appear at the bottom of a 47-member leaderboard. She
closes the tab. Total: 2 minutes 40 seconds.

That night at 8:30am the next morning, her phone buzzes. The
**morning brief** (Feature 9) has arrived: "Welcome back, Day 2 of
your trader career. Today: crude inventories print at 15:30." She
taps the email, lands in the app, sees the **Today hub** (Feature 6)
with today's catalyst, today's mission, and a "Day 2" chapter
overlay from the **7-day onboarding arc** (Feature 2). The arc gates
her gently — today she builds her profile. The QuickLife builder
appears now, when she has a reason to care about her trader's name.

### Week 1 — the activating player

By day 7 she has completed all seven onboarding chapters. The
graduation surface (Feature 2) renders her first **Trader DNA**
(Feature 3) reading: "The Patient Macro Sprinter" with a gold radar
chart. She shares it to her flatmate's WhatsApp, who downloads the
app from the **App Store** (Feature 19) — the first organic install
the product has generated for her. Her **streak counter** (Feature 7)
reads 7. Her **Trader Profile page** (Feature 5) now has actual
content: 3 badges unlocked from the **achievements** system, a 4-trade
P&L history, a DNA card, and one Society Page profile that triggered
when her first trade hit the rookie_standout template.

She gets a **web push** (Feature 8) at noon: "Today's mission: hold
a position through the FOMC." She does. She's now a returning
player.

### Month 1 — the active player

Day 30. She's been playing 25-minute sessions, 5 days a week. Her
**Today hub** is her muscle memory. She's 8th of 47 in the Exeter
league. She's started a Tycoon firm (Greycliff Capital, $52m AUM).
She received her first **weekly recap card** (Feature 12) last
Sunday and posted it to the society Discord, which triggered three
new sign-ups. The **society dashboard** (Feature 14) shows her as
"member of the month" — the officers (using their officer tools)
have featured her copper conviction trade. The **Hall of Fame**
(Feature 15) has her name on the "promising newcomers" list, a
seeded category populated at product launch. Her **Trader Tier**
has crossed from Cadet to Trader. The tier-up triggered a
**career-defining sound** (Feature 17) and a celebratory animation
(Feature 18). She felt it.

She gets a **friend-action push** (Feature 8) on Saturday morning:
"Marcus just took 1st. You're 3rd." She opens the app. She trades.
This is the moment the product became part of her week.

### Year 1 — the rooted player

December 1st. She receives **COmodex Wrapped** (Feature 11): 12
slides, her year in trading. Her DNA matured from "Patient Macro
Sprinter" to "Disciplined Contrarian." Her best week was October.
She traded copper most. She retired one career (with a **Career
Memoir PDF** — Feature 13 — saved to her Hall of Fame). She finished
3rd in the Exeter Cup. She shares the Wrapped to Instagram and her
flatmate (still playing) does the same. December becomes COmodex
month, the way it became Spotify month.

By January, she's a year-2 player. She's on the Exeter CTS committee
(she ran in November). The **society dashboard's officer tools**
(Feature 14) are hers to wield. She posts the Trader of the Month
each Sunday. She's curating the cohort. She onboards the next year
of freshers personally because she remembers her own first-trade
flow vividly — and she now writes Society Page profiles into the
seeded category for new players.

She is what the Vision doc imagined: "a product the user *graduates
with*, not *through*."

---

## Section 5 — What to cut

Cross-cutting cruft that should die. Most lives in the codebase
because nobody had reason to remove it; once the meta features above
ship, several systems are obsolete.

**1. The 1,073-line QuickLife CharacterCreation as the first-touch
surface.** Replace with the 90-second first trade (Feature 1) and a
much shorter day-2 profile builder. The deep avatar system survives
*as an opt-in customisation surface*, not as a gate.

**2. The `Onboarding.jsx` 268-line difficulty picker.** It's reached
only from the customised RunSetup path, asks the player to choose
Learning/Career/Challenge before they have any data, and competes
with the new 7-day onboarding arc. Delete it. Difficulty becomes a
post-week-1 setting on the profile page.

**3. The duplicate `AchievementPanel.jsx` and `AchievementsPanel.jsx`
pair.** One of them is dead but neither has been removed. The `label:
title` shim in `achievements.js` exists only to support both. Pick
the better one (the newer one, AchievementsPanel), delete the other,
remove the shim. The badge case (Feature 5) makes both obsolete
anyway.

**4. The "Single-player. No public leaderboard. Saves stay on this
device." footer copy on AuthScreen.** It's no longer true.

**5. The `traderType` field on the player profile.** A measured DNA
(Feature 3) replaces a declared archetype. The declared field becomes
historical metadata.

**6. The `OVR` overall-rating number on the menu chip.** A four-mode
product cannot be summarised by a single OVR score. The Trader Tier
breakdown (Feature 5) replaces it.

**7. The `CareerCardExport` static-screenshot prompt.** Replaced by
the Career Memoir PDF (Feature 13) and the weekly recap card
(Feature 12), both of which produce real files.

---

## Section 6 — Implementation order

What ships first, second, third — and why. The order is not by
effort; it is by what *unlocks* downstream features.

**Phase 0 — Measurement (week 1).** Ship Feature 20 (analytics +
error reporting) before anything else. Every later feature's impact
is measurable from day one. Without this, the next ten features ship
into a void.

**Phase 1 — The activation funnel (weeks 2–4).** Ship Feature 1
(90-second first trade) and Feature 2 (7-day onboarding arc)
together. These are the single highest-leverage features in this
document — they at least double activation. Until they ship, every
other feature is built on top of an 8% activation funnel.

**Phase 2 — Identity (weeks 5–7).** Ship Feature 5 (Trader Profile
page), Feature 3 (Trader DNA), and start Feature 16 (visual sweep
batch 1 — auth, onboarding, menu). The player now has a *place* to
look at themselves, and the surfaces they encounter first look
modern. Feature 4 (university-first onboarding) ships here too — it
needs the profile page to land into.

**Phase 3 — The daily heartbeat (weeks 8–10).** Ship Feature 6
(Today hub), Feature 7 (streak counter), and Feature 17 (sound
design pass). Together they make the product a daily ritual. Sound
pass ships alongside because every other feature lands better with
audio feedback.

**Phase 4 — Outbound (weeks 11–14).** Ship Feature 8 (web push) and
Feature 9 (morning brief). The product gains its first scheduled
outbound channels. Feature 10 (re-engagement) follows immediately.

**Phase 5 — Society (weeks 15–18).** Ship Feature 14 (society
dashboard), Feature 15 (Hall of Fame), and Feature 12 (weekly recap
card). The society becomes a *first-class entity* and the weekly
shareable loop kicks in.

**Phase 6 — Platform credibility (weeks 19–22).** Ship Feature 19
(Capacitor wrap) and submit to App Stores. Feature 18 (micro-
interaction layer) and Feature 16 batches 2–4 (rest of the visual
sweep) ship in parallel. The product becomes installable and *feels
expensive*.

**Phase 7 — Annual + legacy (weeks 23–26).** Ship Feature 13 (Career
Memoir PDF) and Feature 11 (COmodex Wrapped). The annual moment is
banked. The year-2 player has a shelf full of memoirs.

This sequence ships the 20 features over roughly six months — a
single academic term plus the Christmas break. Each phase is
independently valuable; each phase compounds the previous. The
order should not be re-shuffled lightly: every later phase assumes
the activation funnel and the daily heartbeat are working.

---

*End of META Deep Design v1. Branch:* `arch/design-meta-20260519`.
*Updated: 2026-05-19.*
