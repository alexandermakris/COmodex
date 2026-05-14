# Backlog

Living list of what to build next. Operator reads top of file each cycle.
Newest decisions at top of each section. Move items to "Done" with a date
when merged.

---

## In flight

- **`leagues-refactor`** — Move `Competition.jsx` + `LeagueHub.jsx` into
  `src/modes/leagues/`, collapse the two CareerHub cards into one
  "Leagues" entry. Branch ready, smoke-tested locally, awaiting merge
  to main.

---

## Next up (priority order)

### 1. OSM-style Leagues refactor

**Why now:** the recent Leagues refactor was a code move. The product
model has shifted to OSM-style private leagues (see `docs/PRODUCT.md`).
The mode currently auto-creates a "global competition career" — that
needs to flip to "you must be in a league to play."

**Scope:**

- Replace the "Enter Season" entry with **Create league** + **Join
  league** as the two primary actions.
- League creation flow: name, size cap, season length (4/8/12 weeks or
  academic year), market seed (auto by default; optional host override
  for testing).
- League join flow: invite link → preview league (name, host, members,
  start date, season length) → confirm join.
- **Roster locks at "Start season"** (host action). Late joiners
  blocked; route them to Competitions or to a "next season" prompt.
- One career save per league: rename `commodex_competition_career`
  storage scheme to `commodex_league_career__<leagueId>`.
- "My leagues" dashboard: list of active leagues with the player's
  current rank in each. Click to enter that league's career.
- Update all user-facing copy: "Global Competition" → "Leagues", "Enter
  Season" → "Create / join a league".

**Out of scope:** Backend persistence (leagues stay in localStorage for
now). Real-time leaderboard sync (poll/refresh is fine). Chat.

### 2. Competitions mode skeleton

**Why now:** the brochure already sold this as a real product surface.
Critical for sponsorship pitches. Reuses ~80% of the Leagues simulation
scaffolding.

**Scope:**

- New folder: `src/modes/competitions/`.
- Entry: a list of active competitions ("OPEC Week", "Copper Squeeze",
  etc.). Each card shows: title, theme description, start date,
  duration, current entrant count, prize (if any).
- Join flow: one click → fresh $50k career on the competition's fixed
  seed → date-locked daily progression for the duration.
- Competition end: leaderboard finalises, top finishers get a
  shareable result card.
- One hardcoded scenario to start: "OPEC Week" (7 days, crude focus).
  Scenarios live in `src/modes/competitions/scenarios/`.
- Hook into App.jsx and MainMenu.jsx (third top-level card).

**Out of scope:** Sponsor scorecards (later). Real-time backend
leaderboard (localStorage is fine). Multiple parallel competitions
shown to one user is fine.

### 3. Restructure existing modes into `src/modes/<mode>/`

**Why now:** the convention exists for Leagues already; Tycoon should
follow. Career stays flat in `src/components/` because of file count.

**Scope:**

- Move `src/components/TycoonMode.jsx` + `src/components/tycoon/*` →
  `src/modes/tycoon/`.
- Update all imports.
- Verify Tycoon still loads + offline-catch-up still works in browser.

**Out of scope:** Touching Career-mode files.

### 4. Dead code audit + delete `LifestylePanel.jsx`

**Why now:** small, mechanical, gets the repo cleaner.

**Scope:**

- Produce `docs/DEAD_CODE.md` listing files with zero imports.
- Delete only confirmed-dead files. Known dead:
  `src/components/quicklife/LifestylePanel.jsx`.
- **Do not** delete `quicklife/CharacterCreation.jsx` — it's used by
  `PlayerProfileSetup.jsx`.
- Verify `npm run build` passes after deletions.

---

## Later (no urgency, may not happen)

- **Backend persistence — Wave 2 (database + save sync + leaderboard).**
  Previously scoped in an earlier planning session as the natural follow-on
  to Wave 1 (auth seam, brand purge, AUM fix — already shipped). For
  leagues to be a real social product, member standings need to be
  shared, not stuck in each user's localStorage. Likely Supabase tables:
  `leagues`, `league_members`, `league_scores`, plus `save_slots` for
  cloud-syncing solo Career saves across devices. **Must wait until the
  OSM-style Leagues refactor lands** — building sync against the old
  auto-create-global-career model would have to be redone immediately.
- **Inter-society Cup mode.** Brochure mentions opening the Exeter Cup
  to other UK trading societies next year. Probably a Competition
  variant, not a new mode.
- **Sponsor scorecard generation.** PDF or shareable URL summary at
  end of a sponsored competition.
- **Prize payout flow.** Real money / vouchers / etc. Membership +
  sponsorship funds a prize pool — needs a payout mechanism.
- **In-app league chat.** Probably not needed; Discord covers it.
- **Tycoon multiplayer.** Firms compete by AUM. Probably never.
- **Mobile native wrapper.** PWA today is fine; a real app might come
  if usage justifies it.

---

## Open product questions (parked)

See `docs/PRODUCT.md` "Open questions" section. Move items here when
they become actively blocking.

---

## Done

*(Empty — will populate as tasks merge to main.)*

---

*Updated: 2026-05-14. Maintained by the operator.*
