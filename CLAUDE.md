# CLAUDE.md

You are working on **COmodex** — a React/Vite commodity trading simulation
a standalone product with its own minimal identity ("Raw Materials ·
Refined"). Formerly an Exeter CTS society artefact — debranded on
2026-07-23 by operator decision; do NOT reintroduce Exeter branding in
UI copy. This file is auto-loaded
into every Claude Code session in this repo. Read it before you start
touching code.

## Quick orientation

- **Stack:** React 18, Vite, Tailwind, Supabase (auth + Postgres),
  Framer Motion, Recharts, D3-geo, topojson.
- **Run dev:** `npm run dev` → http://localhost:5173
- **Build:** `npm run build`
- **Env vars required:** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
  in `.env.local`. See `.env.example`.

## The three game modes

COmodex has exactly three game modes. **Read `docs/PRODUCT.md` for the full
spec** — that's the source of truth for what each mode is and how it works.
TL;DR:

- **Career** — solo, long-form. Private market, your own story, no
  leaderboards. Multiple save slots. The default mode for first-timers.
- **Leagues** — multiplayer, long-form (OSM-style). Invite-only private
  leagues with host-defined seasons (4w / 8w / 12w / academic year).
  Each league has its own market, its own roster locked at start, its
  own leaderboard. University societies can host their leagues here.
- **Competitions** — multiplayer, short-form. Open to all platform
  users, fresh $50k sandbox, fixed ~7-day duration. Themed contests +
  sponsored drops. The artefact that drives sponsorship.

Where each mode lives in code:

- **Career** — `src/components/CareerHub.jsx`, the `Game` route in
  `App.jsx`, ~30 sub-routes in `src/components/`. The deepest mode.
- **Leagues** — `src/modes/leagues/` *(renamed from `src/modes/online/`
  2026-07-23, BACKLOG item 2)*. Date-locked, invite-only,
  Supabase-backed with realtime updates.
- **Competitions** — `src/modes/competitions/`. Engine and nine
  hand-authored scenarios built; **mode is currently unreachable from
  the menu**. Re-routing is `BACKLOG.md` item 7.

**Tycoon was cut from scope on 2026-06-18.** The code at
`src/modes/tycoon/` and `src/engine/firmEngine.js` is scheduled for
deletion per `BACKLOG.md` item 12. Do not add new Tycoon features.
If you see "Tycoon" or "Run a firm" in older docs/comments, treat
them as historical.

## Folder conventions

```
src/
├── App.jsx                 ← top-level routing (auth → menu → mode)
├── main.jsx                ← entry
├── modes/                  ← One folder per multiplayer mode.
│   ├── leagues/            ← Leagues mode (renamed from online/ 2026-07-23)
│   ├── competitions/       ← Competitions mode (engine built, not wired)
│   └── tycoon/             ← SCHEDULED FOR DELETION — do not extend
├── components/             ← shared + Career-mode UI (legacy flat layout)
│   ├── shared/             ← cross-mode components (avatars, nav, loading)
│   ├── auth/               ← auth screens
│   └── quicklife/          ← CharacterCreation only; rest deleted
├── engine/                 ← pure logic, no UI. Shared by Career + modes.
├── state/                  ← stores (store.jsx, authContext.jsx,
│                              playerProfile.js)
├── data/                   ← static configs (cities, commodities, firms,
│                              scenarios)
└── utils/                  ← format helpers, sound, small utilities
```

When adding a new multiplayer mode: create `src/modes/<mode>/`.
When adding a new shared component: put it in `src/components/shared/`.
When adding pure logic: it goes in `src/engine/` — no React imports there.

## Workflow

This repo uses a multi-Claude operator/builder/reviewer/planner pattern.
The human plays operator from a browser chat; terminal Claude sessions are
builders and reviewers running in **git worktrees** (one branch = one
worktree).

- See `docs/CYCLE.md` for the full development cycle.
- See `docs/BACKLOG.md` for prioritized open work — every item is
  written as a builder-ready brief.
- See `docs/design/MASTER_ANALYSIS.md` for the audit evidence behind
  current priorities.
- Builders work in their own worktree on a feature branch and push
  when done. Reviewers verify on a separate worktree before merge.

**Autonomous-operator mode (browser-chat operator session):** in-process
`Agent` subagents have **no Bash access in the current sandbox**. They
can Read/Edit/Write files but can't run `npm`/`git`/`node`/etc. Workable
pattern: spawn subagent for the file edit; operator (main session) does
verification (`npm run build`), commit, and push. Reviewer subagents
still work cold-context as long as the review is purely static (read
files, reason about logic, no build runs). The operator handles
build/dev-server checks.

## Anti-patterns and gotchas

These are real things we've hit. Avoid them.

1. **`.env.local` is gitignored and doesn't propagate to new worktrees.**
   When you create a new worktree (`git worktree add ...`), the dev server
   will boot but the app will crash on mount with "missing Supabase
   configuration." Fix: `cp ~/Downloads/COmodex/.env.local <new-worktree>/`
   immediately after creating any worktree.

2. **Supabase free-tier projects auto-delete after long inactivity.**
   When the project is deleted, the URL returns NXDOMAIN, the auth
   client hangs forever (no timeout in `authContext.jsx`), and the app
   sits on the "CONNECTING" splash. Hit on 2026-06-18 — moving to the
   Pro tier is `BACKLOG.md` item 4. Defensive timeout patch is item 20a.

3. **`npm run build` passing ≠ the app works.** Build only checks
   compilation. It does not load the app. Before declaring a UI change
   done, **start the dev server and verify the app actually renders in
   the browser**, including at least one click into the changed surface.

4. **Old "Global Competition" naming.** Pre-refactor copy still calls
   the Leagues season "Global Competition" / "Enter Season". The product
   model is now OSM-style private leagues — see `docs/PRODUCT.md`.
   When you touch user-facing Leagues copy, update it to "Leagues" /
   "Join a league" / "Create a league".

5. **`quicklife/CharacterCreation.jsx` is alive** — it's imported by
   `PlayerProfileSetup.jsx`. Only `quicklife/LifestylePanel.jsx` was
   deleted. Don't `rm -rf` the folder.

6. **Career mode files live flat in `src/components/`.** Don't refactor
   them into a `modes/career/` folder unless you've been asked to —
   there are ~30 of them and the cost of broken imports is high. The
   folder convention applies to *new* modes for now.

7. **Don't widen scope.** Each builder brief is intentionally narrow.
   If you find an unrelated bug, note it in your commit message or
   `docs/BACKLOG.md`, don't fix it inline.

8. **Moving a mode into `src/modes/` breaks `../shared/` imports.**
   Files under `src/components/<mode>/` import shared components via
   `../shared/X.jsx` (resolving inside `src/components/`). After moving
   to `src/modes/<mode>/`, those paths resolve to a non-existent
   `src/modes/shared/`. Rewrite them to `../../components/shared/X.jsx`.
   (Discovered during a prior cross-mode refactor.)

9. **`BACKLOG.md` "shipped feature" counts are not the right scorecard.**
   The "Brochure vs Reality" table at the top of `BACKLOG.md` is the
   operator-facing scorecard. A feature is shipped when the player can
   reach it AND it works end-to-end. A JSX component with stub data is
   not shipped.

## Code style

- **Functional React components.** No class components except error
  boundaries.
- **Tailwind for styling.** No CSS modules, no styled-components.
- **No comments that say WHAT** (well-named identifiers do that). Only
  comments for non-obvious WHY (hidden constraint, subtle invariant,
  workaround for a specific bug).
- **No backwards-compat shims, no feature flags** unless explicitly asked.
  Just change the code.
- **No dead code.** If you replace something, delete the old version.

## Commit & PR style

- One concern per commit. Short subject line, imperative mood
  ("refactor: …", "feat: …", "fix: …", "docs: …", "chore: …").
- When a task touches multiple files, you can squash into one commit.
- Don't push to `main` directly. Push to a feature branch, then merge
  via PR or local merge after review.

## When in doubt

1. Read `docs/PRODUCT.md` for product questions.
2. Read `docs/CYCLE.md` for workflow questions.
3. Read `docs/BACKLOG.md` for "what should I work on next".
4. Read `docs/design/MASTER_ANALYSIS.md` for context on why a current
   priority exists.
5. Ask the operator (the human running you) before widening scope.

*Updated: 2026-06-18. Three-mode product (Career / Leagues / Competitions).
Tycoon cut from scope.*
