# Backlog

The operational scorecard for COmodex. The single document that answers "what
should I work on next." Maintained by the operator.

Rewritten 2026-06-18 against [docs/design/MASTER_ANALYSIS.md](design/MASTER_ANALYSIS.md).
The previous backlog declared 25 of 25 Online features shipped and listed two
human-blocked items; the master analysis proved that scorecard wrong on every
mode. This document replaces it.

**Source of truth ordering:** `docs/PRODUCT.md` for what to build. This
`docs/BACKLOG.md` for what order to build it. `docs/design/MASTER_ANALYSIS.md`
for why. `docs/CYCLE.md` for how. `CLAUDE.md` for orientation. When any of
those disagree, update PRODUCT first, then the others.

**Cadence:** the operator re-reads this file at the start of every cycle.
Items move from In-Flight → Done with a date. Newly-discovered work goes into
the correct horizon section. The "Brochure vs Reality" table at the top is
re-truthed after every merge that touches a mode.

---

## Product update — three modes

The four-mode brochure model is replaced by a three-mode product. Tycoon is
cut from scope. The remaining three modes are:

- **Career** — solo long-form. The trader career arc.
- **Leagues** — social long-form. OSM-style private invite-only seasons.
  The Exeter CTS league lives here.
- **Competitions** — social short-form. Open-roster themed contests, ~7 days,
  fresh $50k. Sponsored drops live here.

The 2×2 matrix in the previous CLAUDE.md is replaced by the list above. There
is no "idle / short-form solo" mode. If you find one in the docs, treat it as
stale and delete the reference.

---

## Brochure vs Reality

The always-current scorecard. Re-truthed after every merge that touches a mode.

| Promise (brochure / PRODUCT.md)        | Status today                              | Gap to close                                                                                                                  |
|----------------------------------------|-------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------|
| **Career mode**                        | **Simulation layer honest as of wave 4**  | All 6 modifiers + 5 abilities wired; missions auto-detect; scenarios playable; nav cut to 11 destinations; single promotion system. Remaining: Trader-tier reward bundle (item 17). |
| **Leagues (OSM-style)**                | **OSM ritual shipped 2026-07-23** (item 3, migration 006 pending prod apply) | Lobby status + host Start Season + roster lock + 4w/8w/12w/academic-year + leaderboard baseline all landed. Remaining: apply migration 006 to prod; six v2 features (chat, draft, mid-season trade, shared portfolio, Cup brackets, society scores) still localStorage despite migration 004 schema being live. |
| **Competitions**                       | **Reachable 2026-07-23** (item 7)         | Three-door MainMenu (Tycoon door gone). Nine scenarios one-tap-joinable from CompetitionsLanding; sponsored cards launch real local runs. Remaining: server-backed membership/leaderboards for sponsored contests. |
| **Sponsor scorecard** *(load-bearing for sponsorship pitch)* | **Client-side v1 shipped 2026-07-23** | Claimable card at competition end: PNG download + print-PDF. Still missing: server-signed rankings, claim tokens, shareable URL — blocked on launch infra (item 4). |
| **Exeter Cup**                         | Schema exists, no UX                      | `cup_brackets` table created in migration 004 but unused. No bracket UI, no final ceremony, no admin flow to seed brackets, no winner declaration. |
| ~~Exeter CTS society identity~~        | **Obsolete 2026-07-23**                   | Operator decision: standalone product, own minimal identity. Exeter branding swept out in 77c6105. |
| ~~Tycoon mode~~                        | **Deleted 2026-07-23**                    | Archived at `_archive/tycoon-2026-07-23/` for one release cycle, then gone. |

---

## Codex audit triage — 2026-07-08

Independent audit at docs/reviews/CODEX_REVIEW.md. Fixed same-day:
option equity double-count (leaderboard-relevant), partial-close mission
gap, journal migration safety, duplicate researchNotes key, blank-view
fallback. Verified stale: the ?join= invite-link finding (already fixed
at HEAD). Queued below by severity:

- **CRITICAL — league_members RLS bypass.** Direct INSERT into any known
  league and arbitrary equity/state UPDATE are permitted despite the
  "RPC only" comment (001_online_leagues.sql:191-199). Fold into the
  server-authority work: writes via RPC only, equity recomputed
  server-side. Blocks any prize-bearing competition.
- **HIGH — sponsored "Join for free" is a placebo.** Appends local React
  state only; no membership, no persistence (SponsoredCompetitions.jsx:
  155-177). Part of BACKLOG item 7 (Competitions reachability).
- **HIGH — league saves are last-write-wins.** No revision column, no
  unload flush; two tabs or a slow network can drop trades
  (LeagueGameView.jsx:338-345). Add a revision/updated_at guard.
- **HIGH — historical scenarios share one save slot.** All scenarios
  write commodex_save_competition-mode and never restore it; runs
  silently overwrite each other (HistoricalScenarioScreen.jsx:272-280).
  Use the per-scenario save helpers that already exist.
- **MEDIUM — v2 tables trust client-authored fields.** Chat author names
  forgeable; trade proposals/shared portfolios can name uninvolved users
  (004_online_v2.sql:160-178). Tighten policies when wiring item 11.
- **LOW — raw Supabase errors reach the UI; invite lookup is an
  enumeration oracle; 1MB entry chunk.**

## In Flight

*(Empty — populate when a builder branch is open.)*

---

## This Week — decisions and the five most painful fixes

The work that has to land before anything else makes sense. These are decisions
or one-line fixes that other items depend on. Land them in order.

### 1. Update `PRODUCT.md` and `CLAUDE.md` to the three-mode model

**Why now.** Every fresh Claude Code session in this repo auto-reads
`CLAUDE.md`. Until it reflects three modes (Career / Leagues / Competitions)
and not four, every builder you dispatch starts with the wrong map.

**Scope.**
- `docs/PRODUCT.md`: rewrite the four-mode section as three modes. Drop the
  Tycoon section entirely. Update locked decisions to reference Career / Leagues
  / Competitions only. Add a note dated 2026-06-18 documenting that Tycoon was
  cut.
- `CLAUDE.md`: replace the 2×2 table with the three-mode list. Update the "where
  each mode lives in code" map: remove Tycoon line; rename `src/modes/leagues/`
  → `src/modes/online/` (or rename the folder to match the doc — see item 2);
  update Competitions line to reflect that the folder exists but the mode is
  unwired. Bump the "Updated" date.
- `docs/CYCLE.md` and `docs/design/MASTER_ANALYSIS.md`: don't rewrite. Leave
  prior references to Tycoon as historical record. PRODUCT and CLAUDE are the
  forward-looking docs.

**Acceptance.** A fresh Claude reading just `CLAUDE.md` cannot mistake the
product for a four-mode model.

**Size.** Small. ~30 minutes of editing.

---

### 2. ~~Resolve the `src/modes/leagues/` vs `src/modes/online/` folder split~~ — DONE 2026-07-23

Option (a) executed: `git mv src/modes/online src/modes/leagues` (26 files),
two import references updated (`App.jsx` lazy import, `CompetitionsLanding.jsx`
mockData import), `CLAUDE.md` re-truthed. Build + 21 tests clean, app boots.
Original brief kept below for the record.

**Why now.** `CLAUDE.md` says Leagues lives at `src/modes/leagues/`. The folder
doesn't exist. The actual folder is `src/modes/online/` (27 files). Every agent
that tries to find Leagues code wastes time on a stale map.

**Scope.** Pick one and enforce it. Either:
- (a) Rename `src/modes/online/` → `src/modes/leagues/` with import path
  updates. Aligns with the doc and with the three-mode product (no more
  "Online" as a generic catch-all).
- (b) Leave `src/modes/online/` as-is and update `CLAUDE.md` to say so.

**Recommended.** (a). The product is three modes; one of them is Leagues; the
folder name should match.

**Out of scope.** Touching anything inside `src/modes/competitions/`.

**Acceptance.** Folder name and `CLAUDE.md` agree. `npm run build` clean.
App boots, Leagues entry works.

**Size.** Small — mechanical rename + grep-and-replace of `from '../online/'`
references.

---

### 3. Fix the Leagues OSM violations

**Why now.** PRODUCT locked decisions #4 (roster locks at season start) and #6
(host picks season length) are both violated by live code. The Exeter CTS
academic-year league literally cannot run on the current implementation. This
is the highest-stakes credibility fix in the document.

**Scope.**
- **Host-controlled Start Season.** Add a `status` column to the `leagues`
  table with default `'lobby'`. Add a "Start season" button to `LeagueLanding`
  visible only to the league host. Clicking flips status to `'live'` and
  triggers a server-side stamp of `start_at`. While `status='lobby'`, do not
  tick game days.
- **Reject post-start joins.** Update the `join_league_by_invite_code` RPC
  in a new migration to check `status='lobby' OR start_at > now()` and return
  an error otherwise. Update the migration-001 comment that says "Allow joining
  mid-league for v1" to reflect the new constraint.
- **Host-defined start date.** Add a `start_at` field to `CreateLeague.jsx`
  (default `now + 24h`, picker for "now / +24h / +1 week / pick date"). Stop
  hardcoding `start_at = now + 60s` in `leagueApi.js:200`.
- **Academic-year duration picker.** Replace the `1/3/7/14/30/90` day array in
  `CreateLeague.jsx:36-43` with `4-week / 8-week / 12-week / academic-year
  (Sep→Mar)`. Compute `end_at` from start + duration. Keep the daily values
  available only as a hidden "advanced" picker if testers need them.
- **Fix the leaderboard initialCash bug.** `LeagueLeaderboard.jsx:16` hardcodes
  `const initial = 50_000`. Read `league.config.starting_cash` and pass to
  `MemberRow` so P&L renders against the right baseline.

**Out of scope.** Anything about chat, draft, mid-season trade, Cup brackets,
society scores. Those are this-month items (see item 11).

**Acceptance.** New migration applied to prod. Creating a league defaults to
`status='lobby'` and `start_at = now + 24h`. The host's dashboard shows a Start
Season button. Joining after start_at returns a clear error. Duration picker
shows academic-year as the default. Leaderboard P&L is correct for non-50k
starting cash.

**Size.** Medium. ~2-3 days for a focused builder.

---

### 4. Stand up launch infrastructure

**Why now.** Sponsor outreach with a `vercel.app` URL is dead on arrival. £20
paid memberships without a privacy policy is legally exposed. Player identity
dying when a browser cache is cleared (because `playerProfile.js` is
localStorage-only) will burn the first 50 members. None of this is in the old
backlog and all of it must exist before the first paid member.

**Scope.**
- **Domain.** Buy `comodex.uk` (or `.app`, `.org`). Point at Vercel/Netlify.
  TLS via the host. Update CORS and Supabase allowed redirect URLs.
- **Hosting.** Deploy `main` to the production domain. Set up preview deploys
  on PR. Confirm Supabase env vars wired in production.
- **Supabase production tier.** Move off free tier to Pro (~$25/mo) with daily
  backups. Run `supabase db push` to apply migrations 001-004 to prod. Confirm
  RLS is on every table.
- **Profiles table.** Create `profiles(id, display_name, avatar, attributes,
  created_at)` keyed on `auth.users.id`. RLS: read public name/avatar via a
  view; read own profile fully; write own only. Mirror `playerProfile.js`
  writes into this table. Update `league_members.display_name` to default
  from `profiles.display_name`.
- **Password reset.** Implement `supabase.auth.resetPasswordForEmail`. Add a
  "Forgot password" link to `AuthScreen`. Build the reset-password page at
  `/auth/reset`.
- **Auth callback route.** Stop using `window.location.origin` as the magic
  link `emailRedirectTo`. Add a real `/auth/callback` route that detects the
  session, finishes hydration, and routes by view.
- **Terms of Service + Privacy Policy.** Draft both, link from AuthScreen
  footer. Cover the £20 membership, data retention (Supabase + localStorage),
  prize/payout flows, and acceptable use. UK consumer law applies.

**Out of scope.** Email service (Resend/Postmark) — that's a this-quarter
item (see operational backbone). Analytics — same.

**Acceptance.** `comodex.uk` (or chosen domain) is live. Production Supabase
has migrations applied. A new user signs up, gets a magic link to their inbox,
clicks it, lands on `/auth/callback`, and is logged in. A logged-in user with
a saved league career on phone-A can log in on phone-B and see the same career
(profile + league membership both server-backed). The footer of AuthScreen
links to live ToS and Privacy pages.

**Size.** Large in calendar days (some of this is admin/sign-up, not code) but
small in builder hours. Most steps are sequential.

---

### 5. Schedule Tycoon deletion

**Why now.** Tycoon is cut from scope (2026-06-18). Until the code is
removed, every search hit, every import, every store reference includes
dead code. `src/engine/firmEngine.js` is also the only file that violates
the `engine/` pure-logic rule (imports a `.jsx` from `modes/tycoon/`).
Removing it is also a code-quality win.

**Scope.** A builder brief for this lands as item 12 (this month). For this
week, the operator decision is: confirm the deletion plan and freeze any new
Tycoon work. No more bug fixes, no more polish, no more sidebar panels.

**Acceptance.** No PR touches `src/modes/tycoon/` or `src/engine/firmEngine.js`
between now and the deletion item shipping. If someone tries, kick the brief
back.

**Size.** Decision-only this week. Real work in item 12.

---

## This Month — the launch path

Ten items. Order matters less than within-this-week, but earlier items unblock
later ones. Aim for one or two in flight at a time; don't try to parallelise
everything.

### 6. Build the sponsor scorecard PDF artefact

**Why.** The single load-bearing piece of the sponsorship pitch. Without it,
no sponsor demo is credible. PRODUCT.md:139-141 calls it "the artefact a
member can attach to a job application." Today it doesn't exist anywhere.

**Scope.**
- Decide format: server-rendered HTML → PDF (via a Vercel/Supabase Edge
  Function with `@react-pdf` or a headless Chromium), or client-side
  `@react-pdf/renderer`. Recommended: server-side, so the sponsor can sign
  the artefact and the player can't fake one.
- New tables: `final_rankings(competition_id, user_id, rank, equity_final,
  prize_label)`, `prize_claims(id, ranking_id, claimed_at, claim_token,
  delivered_at)`. RLS: read own only.
- At competition end, write final rankings server-side (see item 10's
  finalize trigger).
- Top-N finishers see a "Claim your scorecard" button. Click → fetch a signed
  URL to the PDF (rendered on demand, cached for 7 days). PDF includes: player
  name, competition name, final rank, equity curve sparkline, biggest trade,
  date, sponsor logo, sponsor signature line.
- Shareable URL: `comodex.uk/scorecard/<claim_token>` that renders the same
  data as a webpage (for LinkedIn previews).

**Acceptance.** A test sponsored competition completes. A top-3 finisher
downloads a PDF that shows their P&L curve, biggest trade, sponsor logo, and
a signature line. The shareable URL renders correctly when shared to LinkedIn.

**Size.** Medium. Most of the time is design/copywriting; the rendering
pipeline is small.

---

### 7. Make Competitions reachable — surface the 9 hand-authored scenarios

**Why.** Nine polished scenarios across seven formats already exist at
`src/modes/competitions/scenarios/*`. They're orphaned from any UI path. They
are the highest-quality, lowest-effort content the product has.

**Scope.**
- Add a "Featured" tab to the Leagues/Online landing surface (or, depending on
  the product call below, a top-level Competitions door).
- The tab lists the 9 scenarios as cards: title, format, focus commodity,
  duration, simulated entrants, prize chip if any.
- One-tap join: click → `buildCompetitionCareer(scenario)` → drop into
  `LeagueGameView` with `isCompetitionMode=true`.
- Repurpose `HistoricalScenarioScreen.jsx`: replace the `alert('launching
  soon')` with the same one-tap join. Three time-travel scenarios already
  cross-import from `data/historicalScenarios.js`; the wiring exists.
- Add the 3 seeded sponsored cards from `migrations/003` to the same tab,
  flagged "Sponsored" with the sponsor accent color.

**Product call needed (this week).** Is Competitions:
- (a) Its own top-level door on MainMenu, beside Career and Leagues? Three
  doors total.
- (b) A "Featured" sub-tab inside the Leagues/Online surface? Two doors
  total.

Recommendation: (a). Brochure says three modes; surface them as three doors.
The current two-door MainMenu (with Tycoon removed) will look light; making
Competitions a real door fills it correctly.

**Out of scope.** Sponsor scorecard (item 6, separate). Real prize payouts
(item 22, deferred).

**Acceptance.** Main menu has three doors. Click Competitions → see at least
the 9 hand-authored scenarios as cards. One-tap join into any of them. The
scenario plays through `CompetitionDesk` correctly. At day 7 (or scenario
duration), the closed-contest overlay shows final equity and a "View
leaderboard" affordance.

**Size.** Medium. ~3 days. The hard part is the product call above.

---

### 8. Reachability sweep — delete every dead-end button

**Why.** Freshers' Fair demo failure mode is: a student taps a card, sees an
`alert()`, hands the iPad back. The audits found ~30 surfaces that either
no-op or are read-only.

**Scope.** Delete or honestly mark every dead surface.
- `HistoricalScenarioScreen.jsx:43-47` — the alert. Removed by item 7 above.
- The 7 unwired RUN_MODIFIERS in `data/runModifiers.js`. Either wire them
  (see item 9) or delete the cards from `RunSetup.jsx` so the player isn't
  promised something that doesn't fire.
- The 5 unwired archetype `specialAbility` cards in `data/archetypes.js`. Same
  rule: wire (item 9) or delete the ability blurb from the RunSetup card.
- `engine/leagues.js` — 500 lines of dead code with zero importers. Delete.
- `engine/competitionSeed.js` — 47 lines, zero importers. Delete.
- `engine/expertTake.js` — reads variables that don't exist. Either rewrite
  against `state.variables` or delete the surface that calls it.
- `src/pages/`, `src/assets/` — empty committed directories. Remove.
- `src/components/quicklife/` — only `CharacterCreation.jsx` is live; the
  `LifestylePanel.jsx` was already deleted in a prior audit. Move
  `CharacterCreation.jsx` into `src/components/` (or `auth/`) and delete the
  `quicklife/` folder.

**Out of scope.** Tycoon panels (those die with item 12).

**Acceptance.** No `alert()` in any production code path. No engine file with
zero importers. No empty committed directory. `npm run build` clean.

**Size.** Small. ~1 day.

---

### 9. Wire two modifiers + two archetype abilities + auto-detect missions

**Why.** The RunSetup screen lies. Iron Stomach does not disable stop-losses.
Sixth Sense does nothing. Auto-detect missions is the Wordle-style retention
hook that's broken because the engine never checks.

**Scope.**
- **Iron Stomach (modifier)** — in the `CLOSE_TRADE` and `OPEN_TRADE`
  reducer cases, check `isModifierActive(state, 'no_stop_loss')` and forbid
  setting `stopLoss` if active. Show an explanatory tooltip on the trade form.
- **Tight Book (modifier)** — wrap `rank.bookMax` lookups with a modifier check
  that multiplies by 0.5 when `half_book_size` is active.
- **Sixth Sense (archetype, savant)** — add a `usedSixthSense` flag to career
  state and a once-per-run "Peek tomorrow" button on the Brief that reveals
  one commodity's next-day price direction with confidence.
- **Deep Dive (archetype, analyst)** — when reading research / brief details,
  energy cost is halved.
- **Auto-detect missions** — `engine/missions.js` already defines machine-
  checkable conditions. Add a `evaluateMissionCompletion(state, action)`
  selector that runs after `CLOSE_TRADE` and `STEP_MARKET` reducers. Update
  `state.currentMission.completed` when conditions are met. Remove the
  player-marks-it-done UI on the daily mission card.

**Acceptance.** Picking Iron Stomach on RunSetup disables stop-losses for the
whole run. Daily mission card flips to "Complete" the moment the player closes
a winning trade matching the criterion. The mission reward auto-claims after a
short celebration animation.

**Size.** Medium. The hooks are small individually but each touches the
reducer.

---

### 10. Build the 5-minute on-rails Career demo path

**Why.** The Freshers' Fair demo is 90 seconds; the booth iPad will run a
guided tour. The 504-day cohort floor to Trader means no real-time demo will
ever show a promotion — the strongest dopamine beat in the codebase. Without
a promotion in the 5-minute demo, the visitor sees a stat bar tick up and
thinks "idle game."

**Scope.**
- A "Demo mode" flag on a new career: `state.demoMode = true`.
- Day 1 cinematic plays at full speed.
- Tutorial overlay walks the player through: read brief, place first trade,
  close trade, see day summary.
- On day 7, a Promotion Ceremony fires regardless of stats (under demo flag).
  Intern → Graduate. Player sees the cinematic and the gold-foil title reveal.
- Demo mode disables save persistence (`persistMode: 'none'`).
- "Start guided tour" CTA on the AuthScreen or MainMenu.

**Out of scope.** Rebalancing the real cohort gates (deferred). Building new
career content (deferred).

**Acceptance.** Click "Start guided tour" → 5 minutes later, see a promotion
ceremony. No save written. Click "Exit demo" → back to MainMenu.

**Size.** Small-medium. ~2 days.

---

### 11. Wire the v2 Online tables to Supabase

**Why.** Six "shipped" Online features are silently single-player despite
migration 004 schema being live: chat, draft, mid-season trade, shared
portfolio, Cup brackets, society scores. If two members on two phones can't
see the same chat message during the launch night demo, the multiplayer
credibility is gone.

**Scope.** For each of the six features, swap the localStorage read/write
sites for Supabase calls. Use `subscribeToLeagueMembers`-style realtime
subscriptions where state can change without a user action (chat especially).
- `LeagueChat.jsx` → `league_messages` table. Realtime subscription on
  insert.
- `LeagueDraft.jsx` → `league_drafts` table.
- `LeagueMidSeasonTrade.jsx` → `league_trade_proposals` table. Notification
  flow when a proposal is received (deferred to this quarter — for now,
  refresh-on-tab).
- `SharedPortfolioInvite.jsx` → `shared_portfolios` table.
- `ExeterCupView.jsx` → `cup_brackets` + the admin flow to seed brackets.
- `LeagueCaptainPick.jsx` / `league_captain_picks` table.

**Acceptance.** Two test accounts in the same league on two browsers see the
same chat thread within ~1 second of either posting. Draft picks made by
one show up on the other. Cup brackets seeded by an admin appear on both.

**Size.** Large. Mostly mechanical, but six features = six wire-ups, and
each one will surface RLS edge cases.

---

### 12. Delete Tycoon mode

**Why.** Out of scope as of 2026-06-18. Until deleted, the code is dead
weight and `firmEngine.js` is the one engine/modes layer violation.

**Scope.**
- Remove the "Run a Firm" card from `MainMenu.jsx`.
- Remove the `tycoon` view case from `App.jsx`.
- Move `src/modes/tycoon/` → `_archive/tycoon-2026-06-18/` (don't delete
  immediately — the offline-progression UX and the founding cinematics are
  salvageable patterns. Keep them around for reference for one release cycle,
  then delete.)
- Move `src/engine/firmEngine.js` → `_archive/tycoon-2026-06-18/`.
- Remove Tycoon-bridge code from Career: `engine/boutiqueFounder.js`,
  `engine/firmFounding.js`, `state.foundedFirm` field, `FirmFoundingModal.jsx`.
- Remove `tycoonPoints` cross-mode read in `engine/traderTier.js`.
- Remove `commodex_firm_v1` localStorage key references everywhere.
- Update `cohortAlumni.js:110` to drop the `tycoonBuilt` flag.

**Out of scope.** Updating CLAUDE.md / PRODUCT.md / brochure — done in item 1.

**Acceptance.** `npm run build` clean. Main menu shows two doors (Career,
Leagues) or three (with Competitions, per item 7's product call). No reference
to "Tycoon" or "firm" in active code. `_archive/` is gitignored from the
production build but committed to the repo for one cycle.

**Size.** Medium. ~2 days. Mostly mechanical, but the cross-mode read sites
need careful sweep.

---

### 13. Sweep Career mode onto `tokens.js` styling

**Why.** Two design systems coexist. AuthScreen + MainMenu use `tokens.js`;
TopBar + StatsPage + Journal + MarketsPage + DailyLoop + PromotionCeremony +
RetirementScreen fall back to Tailwind utility salad with raw hex literals.
The luxury fintech voice that earns sponsor demos is gone the moment the
player crosses into Career.

**Scope.** Use AuthScreen as the visual reference. Sweep ~30 Career
components.
- Replace raw `#C8A84B` literals with `gold.base`.
- Replace `text-text-secondary` with `ink.muted`-equivalent token usage.
- Add Playfair Display to one signature element per screen (page header).
- Add a global `prefers-reduced-motion` guard via `framer-motion`'s
  `useReducedMotion` hook + a CSS media query.
- Audit touch targets to 44px minimum. Especially: Journal × delete buttons,
  TopBar tabs, the brief Q&A radio buttons.

**Out of scope.** Refactoring `StatsPage` to a tiered dashboard (deferred —
larger effort). Cmd+K command palette (deferred). Mobile MarketsPage redesign
(deferred).

**Acceptance.** TopBar, DailyLoop, Journal, MarketsPage, PromotionCeremony,
RetirementScreen pass a token-audit (`grep '#[0-9A-Fa-f]\{6\}'` returns
nothing outside `tokens.js`). All animations honour `prefers-reduced-motion`.
Touch targets pass a manual 44px check.

**Size.** Large in surface area, small per component. ~4-5 days of focused
sweep work.

---

### 14. Cut Career sub-routes from ~30 to ~10

**Why.** The "Tools ▾" dropdown holds 25 items in 10px text. The freshers'-
fair demo person taps an unfamiliar word in the dropdown and gets lost. The
Simple/Deep toggle is a band-aid; commit to it.

**Scope.**
- Merge the five+ Weekly* surfaces (WeeklyReport, WeeklyFocus, WeeklyChallenges,
  WeeklyQuiz, WeeklyReckoning, MondayRecap, FridayCocktail, WeeklyPeerComparison,
  WeeklyRecapCard, WeeklyReportsArchive) into one Weekly tab with sub-sections.
- Merge Skills, Mastery, Focus, Objectives (the four competence dashboards)
  into one Competence tab.
- Delete (or hide behind a feature flag) the routes for HistoricalScenarioScreen
  (replaced by item 7), Classroom, Mentor, AnnualLetter, BenchmarkTracker (the
  ones with low traffic).
- Default new players into Simple nav. Deep is opt-in via Settings.
- StatsPage gets a hero + 3 KPI tiles + collapsed accordions for the 18 other
  panels (don't render them all at once).

**Out of scope.** Cmd+K command palette (deferred).

**Acceptance.** TopBar in Simple mode shows at most 7 nav items. The "..."
dropdown contains at most 12 items in Deep mode. New players don't see Deep
mode by default. StatsPage on load shows the hero + KPI tiles; 18 accordions
are collapsed.

**Size.** Large. Lots of small file edits. ~5-7 days.

---

### 15. ~~Surface the Exeter CTS identity in copy~~ — OBSOLETE 2026-07-23

**Operator decision 2026-07-23: COmodex is a standalone product.** Exeter
branding was swept OUT of UI copy (commit 77c6105): the cup is now the
Bullion Cup, featured contests are house-curated, the wordmark caption is
"Raw Materials · Refined". Do not implement anything below.

**Why.** "The Exeter Commodity Trading Society" appears nowhere in audited UI
copy. The single defensible competitive wedge is invisible. Hours of work,
converts a generic neutral sim into a specific society product.

**Scope.**
- AuthScreen: wordmark caption changes from "Commodity Trading Terminal" to
  "Exeter CTS · Commodity Trading Terminal".
- MainMenu: same caption update.
- Leagues landing: add an "Exeter CTS league" badge or callout to the official
  Exeter CTS league (when it exists as a real league row, seeded by the
  committee).
- AuthScreen footer: add "A product of the Exeter Commodity Trading Society."
- About / credits: add a short "Who we are" page linked from the footer.

**Out of scope.** Designing a logo (assume the current wordmark stands until
told otherwise). Marketing copy beyond the in-app surface.

**Acceptance.** First-time user landing on AuthScreen sees "Exeter CTS" in
the first viewport.

**Size.** Small. ~3 hours.

---

## This Quarter — operational backbone and structural fixes

Items that aren't launch-blockers but compound. Land them in flight while the
This-Month items take primacy.

### 16. Operational backbone — email, analytics, monitoring, admin dashboard

**Why.** BACKLOG-old flagged these as post-launch. They're pre-launch. The
CTS committee cannot "run Featured Competitions" (item 7) without an admin
UI. Password reset (item 4) needs transactional email. Analytics in
localStorage means zero visibility into launch-night behaviour.

**Scope.**
- **Transactional email** via Resend or Postmark. Magic-link delivery (already
  works via Supabase but customise the template). Password reset (item 4
  hook). Welcome email on signup. League-start notification. Weekly digest
  (later).
- **Analytics** via PostHog (or Plausible if privacy-first). Replace the
  localStorage `analytics.js` with PostHog. Track: signup, profile complete,
  career start, first trade, first promotion, league join, league start,
  competition entry, scorecard claim.
- **Uptime monitoring** via Better Uptime or UptimeRobot. Status page at
  `status.comodex.uk`.
- **Admin dashboard** for the CTS committee: list leagues, list competitions,
  seed sponsored templates, declare winners, mark prize payouts. Either a
  Supabase Studio link with a curated SQL workflow, or a lightweight admin
  page gated by an `is_admin` claim on the user.

**Acceptance.** Launch night dashboard shows real-time signup and trade
counts in PostHog. Committee can spin up a sponsored Competition from the
admin UI without writing SQL.

**Size.** Large. Spread over the quarter.

---

### 17. Add a Trader-tier reward bundle worth the grind

**Why.** Trader unlocks exactly one feature (`skills`) after a ~500-day grind.
Senior unlocks five. The longest grind in the game leads to the smallest
reward.

**Scope.** Move from `engine/unlocks.js`:
- `timeline`, `benchmark`, `career-card` down from Senior to Trader.
- Add a new Trader-only feature: a "Desk Lead" mechanic. Give one trade idea
  to a junior NPC (the intern cohort, already implemented) and watch them
  execute. Rate the execution. This adds a meaningful new mechanic at Trader
  rank that scales the player's role.
- Add a visible "Path to next rank" UI in the Career dashboard showing four
  cohort-system criteria: cohort position, consecutive quarters in band,
  tenure days, slot probability.

**Acceptance.** A Trader-rank career has at least 5 features that weren't
available at Junior. The path-to-promotion is visible at every rank.

**Size.** Medium.

---

### 18. Resolve the dual-promotion-system conflict

**Why.** `engine/ranks.js` declares stat-based gates; `engine/cohortPromotion.js`
declares cohort-relative gates with a 504-day floor to Trader. The cohort one
fires; the stat one is shown in tooltips. The player optimises the wrong thing.

**Scope.** Pick one path:
- (a) Cut cohort `minTenureDays` by ~3x (Trader 504 → 180; VP 756 → 300; etc.)
  AND keep stat-threshold as an additional requirement. Both must pass.
- (b) Demote cohort to a soft modifier on stats. Stats determine eligibility;
  cohort position adjusts the "probability of slot opening this quarter."

Recommended: (b). It's more legible, matches the tooltips, and lets the
stat-tooltip stop lying.

Whichever path: align the tooltips and the `tenureStatus()` text to match the
operative system.

**Acceptance.** A new player can plausibly reach Trader in a session-realistic
timeframe (i.e. 80-120 in-game days under perfect cohort dominance). Tooltips
reflect the operative gate.

**Size.** Medium. Mostly tuning + audit of every promotion-message string.

---

### 19. Centralise localStorage keys + debounce `persist()`

**Why.** 135 raw `localStorage` calls across 30+ files with inconsistent
prefixes is the root cause of the trader-tier bugs. Persisting the whole state
on every dispatch is the main performance hazard.

**Scope.**
- Create `src/state/storageKeys.js` exporting every key as a typed constant
  with helper functions (`careerKey(slot)`, `leagueCareerKey(leagueId)`).
- Sweep every `localStorage.getItem/setItem` call to use the helpers.
- Add a `persist()` debounce of ~500ms.
- Add a `shouldPersist(action)` gate that skips pure-UI actions
  (`CLEAR_TRADE_FLASH`, `CLEAR_COHORT_CHATTER`, etc.).
- Add `state.persistMode: 'career' | 'supabase' | 'none'` so league careers
  don't auto-write to localStorage anymore.
- Fix the trader-tier key/shape mismatches in `engine/traderTier.js`.
- Bound the growth of `closedTrades`, `journal`, `equityHistory`,
  `dailyPnLHistory`, `careerTimeline`, `consequenceLog` with consistent
  `.slice(-N)` at every push site.

**Acceptance.** Single source of truth for every storage key. `persist()`
fires at most twice per second under heavy activity. Trader Tier badges
reflect real career and competition activity.

**Size.** Medium.

---

### 20a. Add a timeout to the auth-loading shell

**Why.** Today, if the Supabase backend is unreachable (project paused, deleted,
DNS down, free-tier auto-delete), `supabase.auth.getSession()` never resolves
and the app hangs forever on the `AuthLoadingShell` ("CONNECTING…"). Discovered
2026-06-18 when the free-tier project at `neupqktowldunlbhgiuo.supabase.co` was
deleted (NXDOMAIN). The user sees a stuck splash instead of the auth screen.

**Scope.** In `src/state/authContext.jsx:25`, race the `getSession()` promise
against a 5-second timeout. On timeout, treat as unauthenticated (`setSession(null);
setLoading(false)`) and log a `console.warn` so the operator sees the cause.
Optionally show a tiny "Backend unreachable — try again" hint on the AuthScreen
when the timeout path fires.

**Acceptance.** With a broken `.env.local` URL, the app shows the AuthScreen
within 5 seconds instead of hanging.

**Size.** One-liner equivalent. ~15 minutes.

---

### 20. Delete dead engine code

**Why.** Compounding cognitive load. The audits found four stale shock
engines, several orphaned helpers, duplicated achievement IDs, dead rank
tiers.

**Scope.**
- Delete `engine/expertTake.js` (or rewrite against `state.variables`).
- Delete or rewrite `engine/commodityArcs.js`, `economicSurprises.js`,
  `geopoliticalEvents.js`, `weatherEvents.js` — all reference variables and
  commodity IDs that don't exist.
- De-duplicate `engine/achievements.js`: `first_promotion` (lines 138 + 379),
  `partner`/`made_partner` (146 + 394), `survived_drawdown`/`survivor` (113 +
  298).
- Make Quick Climb achievement reachable or delete it.
- Remove dead rank tiers from `engine/metaProgression.js` (`director`, `md` —
  don't exist in `ranks.js`).
- Consolidate the three independent mulberry32 implementations into the
  canonical `engine/prng.js`.

**Acceptance.** Zero engine files with zero importers. No duplicate
achievement IDs. Every PRNG call routes through `engine/prng.js`.

**Size.** Small-medium. Mechanical.

---

## Deferred — post-September

Real improvements that don't earn September. Revisit in October.

- **Decompose `src/state/store.jsx`** (4,480 lines, 194 reducer cases) into
  per-system reducers (marketReducer, positionsReducer, cohortReducer,
  uiReducer) combined into one provider.
- **Expand rival roster from 3 to 12-15 named traders** with persona pools
  and city rotation.
- **Build out the 5 newer cities** (Chicago, NY, Shanghai, São Paulo, Lagos)
  to content parity with the original 5: city arc, situation cards, offices
  entry, historical scenarios.
- **Triple historical scenarios** to ~25, with scenarios specific to non-
  energy commodities (cocoa 2024, copper 2024 squeeze, palm oil 2008, sugar
  2010, lithium 2022, coffee 1994).
- **Expand CommodTimes headline families** from 20 to 40-50.
- **Generate cohort from name+style pools** instead of the hardcoded 9.
- **Make Hartwell, Webb, and the MD actual characters** with persistent state
  — relationship arcs that change vocabulary, not just border colour.
- **Rewrite the retirement letter** to cite the player's actual career —
  `state.personalBests.biggestWin`, the city posting arc, the worst drawdown.
- **Push notifications.** Service worker + VAPID keys + an Edge Function
  dispatcher. The brochure pitches the weekly digest as a retention hook.
- **App Store wrap** via Capacitor. Apple Developer account ($99/year).
- **Server-authoritative pricing / anti-cheat.** Move price ticks to an Edge
  Function so league members can't edit their own `equity` jsonb.
- **Inter-society Cup mode** — Competition variant for cross-society contests
  when the brochure's "open to other UK trading societies next year" promise
  is ready.
- **Real-time anti-cheat with signed price feeds** — Edge Function-side
  replay of engine ticks with the league seed.
- **In-app league chat upgrade beyond text** — emoji reactions, threading.
  Discord covers most cases; revisit if data says we need in-app.

---

## Done

Historical record. Date-stamped on merge.

- **2026-07-23 — remediation wave 5** — Expert-report response
  (`docs/reviews/EXPERT_REPORT_2026-07-23.md`,
  `docs/design/REMEDIATION_PLAN_2026-07-23.md`): honest promotion gate on
  its own branch (`fix/promotion-truth` @ `54bbd65`, not yet merged —
  objectives now guarantee promotion once tenure clears half the floor,
  bypassing cohort position/quarters/slot; tenure floors front-loaded;
  the contradictory stat-threshold copy removed); geopolitical crises now
  actually move prices and options are vol-priced instead of a flat-fee
  money pump (`9231c66`); the front door no longer drops league invites
  across the magic-link redirect and gained a real no-account guest demo
  path (`8a0df33`); league saves are revision-guarded against last-write-
  wins data loss and the v2 social tables are hardened against identity
  spoofing (`9e59554`, migration 007 — authored, not applied to any DB).
- **2026-07-23 — wave 4** — Item 8 (reachability sweep: 4 dead engine
  files deleted, quicklife dissolved, Solo Desk wired — all 6 modifiers
  live), item 10 (DemoTour overlay + visible Guided-tour entry), item 12
  (Tycoon deleted, archived one cycle; Triple Crown re-based on a
  competition win), and item 6 v1 (client-side claimable competition
  scorecard; server-signed rankings deferred behind item 4).
- **2026-07-23 — wave 3** — Item 3 (Leagues OSM: lobby/start/durations/
  baseline, migration 006 authored), item 7 (Competitions top-level door,
  9 scenarios + sponsored cards playable), debrand to standalone identity
  (item 15 obsoleted), and a mount-blocking `nextRank` import bug fixed
  (dev blank-screen; build-only verification had masked it).

- **2026-06-18 — `docs: install operator/builder/reviewer workflow + unlock flagship features`** — CLAUDE.md auto-orientation; PRODUCT/CYCLE/BACKLOG docs;
  builder/reviewer brief templates; relaxed CommodTimes + Trade Archive to
  always-on; demoted Correlations, Heat Map, Historical Scenarios to day-3+.
  Merged in `95a6484`/`e776e1c`.
- **2026-06-18 — `feat: cycle v2 — add Planner role to post-merge cycle`** —
  CYCLE.md updated to formalise the Planner subagent that suggests next tasks
  after each merge. Merged in `b6e3df4`.
- **2026-05-14 — `leagues-refactor`** — Moved `Competition.jsx` + `LeagueHub.jsx`
  into `src/modes/leagues/`, collapsed the two CareerHub cards into one
  "Leagues" entry. Merged in `95a6484`. *(Note: folder later renamed to
  `src/modes/online/` and pending re-rename in item 2.)*

*(Older entries archived. This list documents merges since the BACKLOG rewrite.)*

---

## Open product questions

Decide when relevant. Do not let them block work that doesn't depend on them.

- **Exeter CTS league onboarding.** Does signing up with an `@exeter.ac.uk`
  email auto-add to the official league, or does every new member need an
  invite link? Recommended: invite-link, surfaced at the Freshers' Fair.
- **League max size.** Hard cap (50?), soft warning ("works best with
  10-30"), or unlimited? Recommended: 50 hard cap on the official Exeter
  league, 30 default on private leagues.
- **Sponsored contests storage.** Materialise as `leagues` rows on first join,
  or keep `sponsored_templates` separate with a parallel `competition_entries`
  table? Recommended: separate `competitions` + `competition_entries` tables.
  Locks the schema before more code lands.
- **Inter-society Cup.** Competition variant or new mode? Recommended:
  Competition variant. Defer until 2027.
- **Prize payouts.** Cash via Stripe, vouchers, in-kind sponsor items? Needs
  a committee decision before sponsor outreach. Recommended: vouchers + Stripe
  for committee payouts, sponsors handle their own.
- **Public profile / leaderboard.** Are member trading careers visible to
  non-members on a public leaderboard? Recommended: opt-in public profiles;
  private by default.

---

*Maintained by the operator. Last truthed: 2026-06-18.*
