# CLAUDE.md

You are working on **COmodex** — a React/Vite commodity trading simulation
built for the Exeter Commodity Trading Society. This file is auto-loaded
into every Claude Code session in this repo. Read it before you start
touching code.

## Quick orientation

- **Stack:** React 18, Vite, Tailwind, Supabase (auth), Framer Motion,
  Recharts, D3-geo, topojson.
- **Run dev:** `npm run dev` → http://localhost:5173
- **Build:** `npm run build`
- **Env vars required:** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
  in `.env.local`. See `.env.example`.

## The four game modes

COmodex has exactly four game modes. **Read `docs/PRODUCT.md` for the full
spec** — that's the source of truth for what each mode is and how it works.
TL;DR:

|              | Solo (private)        | Multiplayer (others join)       |
| ------------ | --------------------- | ------------------------------- |
| Long-form    | **Career**            | **Leagues** (OSM-style)         |
| Short-form   | **Tycoon** (idle)     | **Competitions** (open, 7-day)  |

Where each mode lives in code:

- **Career** — `src/components/CareerHub.jsx`, the `Game` route in
  `App.jsx`, ~30 sub-routes in `src/components/`. The deepest mode.
- **Tycoon** — `src/modes/tycoon/` (TycoonMode + sub-components).
  Self-contained with its own engine (`src/engine/firmEngine.js`).
- **Leagues** — `src/modes/leagues/` (consolidated from the old
  `Competition.jsx` + `LeagueHub.jsx`). Date-locked, invite-only.
- **Competitions** — not yet built. Will live in `src/modes/competitions/`.
  Skeleton planned next.

The brochure's "Flash" name has been replaced by **Competitions** —
same concept, clearer name.

## Folder conventions

```
src/
├── App.jsx                 ← top-level routing (auth → menu → mode)
├── main.jsx                ← entry
├── modes/                  ← One folder per non-Career mode.
│   ├── leagues/            ← Leagues mode + its sub-components
│   └── tycoon/             ← Tycoon mode + its sub-components
├── components/             ← shared + Career-mode UI (legacy flat layout)
│   ├── shared/             ← cross-mode components (avatars, nav, loading)
│   ├── auth/               ← auth screens
│   └── quicklife/          ← partially used (CharacterCreation is alive;
│                              LifestylePanel was deleted in dead-code audit)
├── engine/                 ← pure logic, no UI. Shared by all modes.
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

This repo uses a multi-Claude operator/builder/reviewer pattern. The human
plays operator from a browser chat; terminal Claude sessions are builders
and reviewers running in **git worktrees** (one branch = one worktree).

- See `docs/CYCLE.md` for the full development cycle.
- See `docs/BACKLOG.md` for prioritized open work.
- Builders work in their own worktree on a feature branch and push when
  done. Reviewers verify on a separate worktree before merge.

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

2. **`npm run build` passing ≠ the app works.** Build only checks
   compilation. It does not load the app. Before declaring a UI change
   done, **start the dev server and verify the app actually renders in
   the browser**, including at least one click into the changed surface.

3. **Old "Global Competition" naming.** Pre-refactor copy still calls the
   Leagues season "Global Competition" / "Enter Season". The product
   model has shifted to OSM-style private leagues — see `docs/PRODUCT.md`.
   When you touch user-facing Leagues copy, update it to "Leagues" /
   "Join a league" / "Create a league".

4. **`quicklife/CharacterCreation.jsx` is alive** — it's imported by
   `PlayerProfileSetup.jsx`. Only `quicklife/LifestylePanel.jsx` is dead.
   Don't `rm -rf` the folder.

5. **Career mode files live flat in `src/components/`.** Don't refactor
   them into a `modes/career/` folder unless you've been asked to — there
   are ~30 of them and the cost of broken imports is high. The folder
   convention applies to *new* modes for now.

6. **Don't widen scope.** Each builder brief is intentionally narrow. If
   you find an unrelated bug, note it in your commit message or
   `docs/BACKLOG.md`, don't fix it inline.

7. **Moving a mode into `src/modes/` breaks `../shared/` imports.** Files
   under `src/components/<mode>/` import shared components via
   `../shared/X.jsx` (resolving inside `src/components/`). After moving
   to `src/modes/<mode>/`, those paths resolve to a non-existent
   `src/modes/shared/`. Rewrite them to `../../components/shared/X.jsx`.
   (Discovered in the Tycoon → `src/modes/tycoon/` move.)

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
4. Ask the operator (the human running you) before widening scope.

*Updated: 2026-05-14*
