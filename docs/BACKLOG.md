# Backlog

Living list of what to build next. Operator reads top of file each cycle.
Newest decisions at top of each section. Move items to "Done" with a date
when merged.

---

## In flight

*(Empty.)*

---

## Next up (priority order)

### 1. OSM-style Leagues refactor — Wave 2 (per-league saves + remaining flows)

**Why now:** Wave 1 of this refactor shipped 2026-05-14 (3 PRs):
entry-flow swap (LeagueHub is now the landing when no active league),
storage-keying helper (`leagueCareerKey(leagueId)`), and rank display
on the My-Leagues list. The helper is **not yet wired into the save
load logic** — that's the gap that motivates Wave 2.

**Scope (Wave 2):**

- Wire `leagueCareerKey(activeLeague.id)` into `LeaguesMode.jsx` save/load:
  `loadCompetitionCareer()` and `saveCompetitionCareer()` currently read
  from year-keyed `commodex_competition_<year>`. They need to switch to
  the per-league key when an active league is selected. The year-keyed
  fallback can stay for legacy-save migration on first load (read old
  key, write new key, delete old).
- League creation flow polish: confirm `LeagueSetup.jsx` captures name,
  size cap, season length (4/8/12 weeks or academic year), market seed
  (auto by default; optional host override for testing). Today: TBD —
  audit before scoping the next builder brief.
- **Roster locks at "Start season"** (host action). Late joiners
  blocked; route them to Competitions or to a "next season" prompt.
- Stale "season" / "Global Competition" copy in `CompetitionInfoPanel`
  (LeaguesMode.jsx:455-470) — reword to per-league framing.
- Update mode-locations table in `CLAUDE.md` once Wave 2 is done.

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

### 3. Adjudicate the "Needs human review" dead-code list

**Why now:** `docs/DEAD_CODE.md` lists 7 unimported scaffolds awaiting a
human "keep or kill" call. Operator can't auto-delete — these are
in-progress feature scaffolds, not dead-on-arrival. Needs Alex's call
per file.

**Scope:**

- For each file in the "Needs human review" bucket of `docs/DEAD_CODE.md`,
  decide: keep (and add a stub `// TODO:` tracking issue), kill (delete),
  or move to `docs/parked/` for later revival.
- Update `docs/DEAD_CODE.md` after adjudication: empty the "Needs review"
  bucket, move outcomes to either "Confirmed dead, deleted" or "Kept
  (in-flight feature scaffold)".

**Out of scope:** Reviving any of the scaffolds into actual features.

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

- **2026-05-14 — Leagues refactor, Wave 1 (3 PRs)**:
  - `feature/leagues-storage-keying` — added `leagueCareerKey(leagueId)` + `LEAGUE_CAREER_PREFIX` to `engine/leagues.js`. Merged in `9deaa69`.
  - `feature/leagues-create-join-ui` — `LeaguesMode` now boots to `LeagueHub` when no active league (was: auto-create global competition career); "Enter Season" UI removed; `MainMenu.jsx` comment fixed. Merged in `8069944`.
  - `feature/my-leagues-dashboard` — each league card on `LeagueHub` now shows player rank `N/total`. Merged in `8251791`.
- **2026-05-14 — `refactor/tycoon-into-modes`** — Moved Tycoon mode
  (TycoonMode.jsx + 11 tycoon sub-components) from `src/components/` to
  `src/modes/tycoon/`. Fixed cross-mode `../shared/` imports. Merged in
  `95fe8a6`.
- **2026-05-14 — `chore/dead-code-audit`** — Produced `docs/DEAD_CODE.md`
  (8 unimported files identified, 7 bucketed for human review). Deleted
  `src/components/quicklife/LifestylePanel.jsx`. Merged in `443c4d4`.
- **2026-05-14 — `leagues-refactor`** — Moved `Competition.jsx` +
  `LeagueHub.jsx` into `src/modes/leagues/`, collapsed the two CareerHub
  cards into one "Leagues" entry. Merged in `95a6484`.

---

*Updated: 2026-05-14. Maintained by the operator.*
