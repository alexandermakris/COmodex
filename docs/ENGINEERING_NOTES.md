# Engineering Notes

Stack orientation, folder conventions, and hard-won anti-patterns for
COmodex. Moved out of the root `CLAUDE.md` on 2026-07-25 when that file
was rewritten to be a short, remediation-focused rules doc — nothing here
was deleted, it just isn't auto-loaded every session anymore. Read this
when you need folder placement, run commands, or want to check whether a
trap you're about to fall into is already documented.

## Quick orientation

- **Stack:** React 18, Vite, Tailwind, Supabase (auth + Postgres),
  Framer Motion, Recharts, D3-geo, topojson.
- **Run dev:** `npm run dev` → http://localhost:5173
- **Build:** `npm run build`
- **Env vars required:** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
  in `.env.local`. See `.env.example`.

## The three game modes

COmodex has exactly three game modes. **Read `docs/PRODUCT.md` for the
full spec** — that's the source of truth for what each mode is and how it
works. TL;DR:

- **Career** — solo, long-form. Private market, your own story, no
  leaderboards. Multiple save slots. The default mode for first-timers.
- **Leagues** — multiplayer, long-form (OSM-style). Invite-only private
  leagues with host-defined seasons (4w / 8w / 12w / academic year).
  Each league has its own market, its own roster locked at start, its
  own leaderboard.
- **Competitions** — multiplayer, short-form. Open to all platform
  users, fresh $50k sandbox, fixed ~7-day duration. Themed contests +
  sponsored drops. The artefact that drives sponsorship.

Where each mode lives in code:

- **Career** — `src/components/CareerHub.jsx`, the `Game` route in
  `App.jsx`, ~30 sub-routes in `src/components/`. The deepest mode.
- **Leagues** — `src/modes/leagues/` *(renamed from `src/modes/online/`
  2026-07-23, `docs/BACKLOG.md` item 2)*. Date-locked, invite-only,
  Supabase-backed with realtime updates.
- **Competitions** — `src/modes/competitions/`. Engine and nine
  hand-authored scenarios built and reachable from the main menu.

**Tycoon was cut from scope on 2026-06-18.** The code is archived at
`_archive/tycoon-2026-07-23/`. Do not add new Tycoon features. If you see
"Tycoon" or "Run a firm" in older docs/comments, treat them as historical.

## Folder conventions

```
src/
├── App.jsx                 ← top-level routing (auth → menu → mode)
├── main.jsx                ← entry
├── modes/                  ← One folder per multiplayer mode.
│   ├── leagues/             ← Leagues mode (renamed from online/ 2026-07-23)
│   ├── competitions/       ← Competitions mode
│   └── tycoon/             ← DELETED — archived at _archive/tycoon-2026-07-23/
├── components/             ← shared + Career-mode UI (legacy flat layout)
│   ├── shared/             ← cross-mode components (avatars, nav, loading)
│   └── auth/               ← auth screens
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

This repo also supports a heavier multi-Claude operator/builder/reviewer/
planner pattern for larger, multi-agent work — see `docs/CYCLE.md` and
`docs/BACKLOG.md`. That workflow is unchanged and still available; the
`build-remediation-item` skill and `commodex-reviewer`/
`commodex-test-verifier` subagents (see root `CLAUDE.md`) are a lighter,
single-session alternative specifically for grinding through the S1–S9
remediation items one at a time.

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
   Pro tier is `docs/BACKLOG.md` item 4.

3. **`npm run build` passing ≠ the app works.** Build only checks
   compilation. It does not load the app. Before declaring a UI change
   done, **start the dev server and verify the app actually renders in
   the browser**, including at least one click into the changed surface.

4. **Old "Global Competition" naming.** Pre-refactor copy occasionally
   still calls the Leagues season "Global Competition" / "Enter Season".
   The product model is OSM-style private leagues — see `docs/PRODUCT.md`.
   When you touch user-facing Leagues copy, use "Leagues" / "Join a
   league" / "Create a league".

5. **`quicklife/CharacterCreation.jsx` was moved, not deleted.** It now
   lives at `src/components/CharacterCreation.jsx`, imported by
   `PlayerProfileSetup.jsx`. Don't recreate a `quicklife/` folder.

6. **Career mode files live flat in `src/components/`.** Don't refactor
   them into a `modes/career/` folder unless you've been asked to —
   there are ~30 of them and the cost of broken imports is high. The
   folder convention applies to *new* modes for now.

7. **Don't widen scope.** If you find an unrelated bug, note it — don't
   fix it inline. (This is doubly true during the S1–S9 remediation push
   — see root `CLAUDE.md`.)

8. **Moving a mode into `src/modes/` breaks `../shared/` imports.**
   Files under `src/components/<mode>/` import shared components via
   `../shared/X.jsx` (resolving inside `src/components/`). After moving
   to `src/modes/<mode>/`, those paths resolve to a non-existent
   `src/modes/shared/`. Rewrite them to `../../components/shared/X.jsx`.

9. **`docs/BACKLOG.md`'s "Brochure vs Reality" table is the real
   scorecard**, not a raw feature count. A feature is shipped when the
   player can reach it AND it works end-to-end. A JSX component with stub
   data is not shipped.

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
2. Read `docs/CYCLE.md` for workflow questions (the heavier multi-agent
   cycle).
3. Read `docs/BACKLOG.md` for "what should I work on next" beyond S1–S9.
4. Read `docs/design/MASTER_ANALYSIS.md` for context on why a priority
   exists.
5. Ask the operator (the human running you) before widening scope.
